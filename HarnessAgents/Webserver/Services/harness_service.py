"""Service layer coordinating HarnessBuilder, SSE streaming, HITL approvals, and chat runs."""
from __future__ import annotations

import asyncio
import json
import logging
import os
import queue
import threading
import time
from pathlib import Path
from typing import Any, AsyncGenerator, Dict, Optional, Set

from Application.Env import load_env
from Webserver.HarnessBuilder import (
    build_harness,
    default_model_name,
    load_agent_roster,
    load_runtime_config,
    save_agent_roster,
    save_runtime_config,
)
from Webserver.Models.schemas import AgentEvent, HitlAction
from Webserver.Repository.harness_repo import HarnessRepository

load_env()

logger = logging.getLogger("Hyperflow.HarnessAgents.Webserver.Service")


class HarnessService:
    def __init__(self, harness_dir: Path, workspace_root: Path):
        rt = load_runtime_config(workspace_root)
        agent_cfg = rt.get("agent") or {}
        self.harness_dir = harness_dir
        self.workspace = workspace_root
        self.current_model = default_model_name(workspace_root)
        self.current_sandbox = str(agent_cfg.get("sandbox", "local"))
        self.repo = HarnessRepository(harness_dir / ".sessions")

        self.pending_hitl: Dict[str, HitlAction] = {}
        self.hitl_decisions: Dict[str, bool] = {}
        self.hitl_answers: Dict[str, str] = {}
        self.hitl_waiters: Dict[str, threading.Event] = {}

        self._subscribers: Set[asyncio.Queue] = set()
        self._loop: Optional[asyncio.AbstractEventLoop] = None
        self._current_run_queue: Optional[queue.Queue] = None
        self._run_lock = threading.Lock()
        self._bg_engines: Dict[str, Any] = {}
        self._completed_chats_since_sweep = 0

    def is_running(self) -> bool:
        return self._run_lock.locked()

    def get_subsystems_snapshot(self) -> Dict[str, Any]:
        from Webserver.HarnessBuilder import a2a_endpoints_from_env, load_agent_roster

        bg_engine = self._bg_engines.get(str(self.workspace))
        bg_tasks = []
        if bg_engine is not None:
            for r in bg_engine.list():
                bg_tasks.append({
                    "task_id": r.task_id,
                    "kind": r.kind,
                    "name": r.name,
                    "status": r.status,
                    "depth": (r.payload or {}).get("depth", 0),
                    "created_at": r.created_at,
                    "last_updated_at": r.last_updated_at,
                })
        return {
            "background_tasks": bg_tasks,
            "roster": load_agent_roster(self.workspace),
            "a2a_endpoints": a2a_endpoints_from_env(),
        }

    def set_sandbox(self, kind: str) -> str:
        if kind in ("local", "docker"):
            self.current_sandbox = kind
        return self.current_sandbox

    def emit(self, event: AgentEvent) -> None:
        if self._loop and not self._loop.is_closed():
            for q in list(self._subscribers):
                try:
                    self._loop.call_soon_threadsafe(q.put_nowait, event)
                except Exception:
                    pass

    def request_hitl_approval(self, action: HitlAction) -> bool:
        self.pending_hitl[action.id] = action
        evt = threading.Event()
        self.hitl_waiters[action.id] = evt
        ev = AgentEvent(type="hitl_request", data=action.to_dict())
        self.emit(ev)
        if self._current_run_queue is not None:
            self._current_run_queue.put(ev)
        evt.wait(timeout=300)
        decision = self.hitl_decisions.get(action.id, False)
        self.pending_hitl.pop(action.id, None)
        self.hitl_waiters.pop(action.id, None)
        self.hitl_decisions.pop(action.id, None)
        return decision

    def submit_hitl_decision(
        self, action_id: str, decision: bool, always_allow: bool = False, answer: Optional[str] = None
    ) -> bool:
        if action_id in self.pending_hitl:
            action = self.pending_hitl[action_id]
            if always_allow and decision:
                try:
                    from Application.HITL.Policy import PermissionStore
                    from Application.Paths import state_dir
                    store = PermissionStore(state_dir(self.workspace) / "permissions.json")
                    tool_name = action.tool_name or action.arguments.get("command") or action.command or action.title
                    store.grant_tool(tool_name)
                except Exception as e:
                    logger.warning("Error saving always_allow grant: %s", e)
            self.hitl_decisions[action_id] = decision
            if answer is not None:
                self.hitl_answers[action_id] = answer
            resolved_ev = AgentEvent(
                type="hitl_resolved",
                data={
                    "actionId": action_id,
                    "decision": decision,
                    "alwaysAllow": always_allow,
                    "answer": answer or "",
                },
            )
            self.emit(resolved_ev)
            if self._current_run_queue is not None:
                self._current_run_queue.put(resolved_ev)
            if action_id in self.hitl_waiters:
                self.hitl_waiters[action_id].set()
            return True
        return False

    async def stream_events(self) -> AsyncGenerator[str, None]:
        if self._loop is None or self._loop.is_closed():
            self._loop = asyncio.get_running_loop()
        q: asyncio.Queue = asyncio.Queue()
        self._subscribers.add(q)
        try:
            while True:
                try:
                    event: AgentEvent = await asyncio.wait_for(q.get(), timeout=15.0)
                    yield f"data: {json.dumps(event.to_dict())}\n\n"
                except asyncio.TimeoutError:
                    yield f": heartbeat {int(time.time())}\n\n"
                except asyncio.CancelledError:
                    break
        finally:
            self._subscribers.discard(q)

    async def send_message_async(
        self,
        message: str,
        session_id: Optional[str] = None,
        model_name: Optional[str] = None,
    ) -> AsyncGenerator[str, None]:
        sid = self.repo.create_or_update_session(session_id, model=model_name or self.current_model)
        self.repo.record_turn(sid, "user", message)

        yield f"data: {json.dumps(AgentEvent(type='message', data={'role': 'user', 'content': message, 'sessionId': sid}).to_dict())}\n\n"

        q: queue.Queue = queue.Queue()
        self._current_run_queue = q

        def _emit_to_dashboard(event_type: str, data: Dict[str, Any]):
            ev = AgentEvent(type=event_type, data=data)
            self.emit(ev)
            if self._current_run_queue is not None:
                self._current_run_queue.put(ev)

        def _hitl_approver(name: str, arguments: dict, risk: Any) -> Any:
            if name == "__ask_human__":
                action = HitlAction(
                    id=arguments.get("id") or f"hitl_q_{int(time.time() * 1000)}",
                    type="hitl_question",
                    title=arguments.get("title") or "Agent Question",
                    file_path="",
                    risk=arguments.get("risk") or "HITL_QUESTION",
                    description=arguments.get("question") or "",
                    mode=arguments.get("mode") or "input",
                    question=arguments.get("question") or "",
                    options=list(arguments.get("options") or []),
                )
                self.request_hitl_approval(action)
                return self.hitl_answers.pop(action.id, "")
            risk_name = risk.name if hasattr(risk, "name") else str(risk)
            cmd_name = str(arguments.get("command", name)) if arguments else name
            action = HitlAction(
                id=f"hitl_{int(time.time() * 1000)}",
                type="tool_execution",
                title=f"Execute {name}",
                file_path=str(arguments.get("path", "") if arguments else ""),
                diff_preview=json.dumps(arguments or {}, indent=2, default=str)[:2000],
                command=cmd_name,
                risk=risk_name,
                arguments=arguments or {},
                description=f"Action '{name}' requests execution in sandbox ({risk_name}).",
                mode="permission",
                tool_name=name,
            )
            return self.request_hitl_approval(action)

        def _worker():
            try:
                # Share one TaskEngine per workspace so background tasks and
                # subagents survive across per-message Harness rebuilds.
                from Application.BackgroundWorkers import TaskEngine
                engine_key = str(self.workspace)
                bg_engine = self._bg_engines.get(engine_key)
                if bg_engine is None:
                    def _on_bg_update(rec):
                        payload_dict = rec.payload or {}
                        role_name = str(payload_dict.get("role") or "")
                        task_preview = str(payload_dict.get("task") or "").splitlines()[0][:64] if payload_dict.get("task") else ""
                        data = {
                            "task_id": rec.task_id,
                            "kind": rec.kind,
                            "name": rec.name,
                            "role": role_name,
                            "title": task_preview or rec.name,
                            "status": rec.status,
                            "background": True,
                        }
                        depth = payload_dict.get("depth")
                        if depth is not None:
                            data["depth"] = int(depth) + 1
                        if rec.status in ("completed", "failed", "cancelled"):
                            preview = rec.result or (rec.error or {}).get("message", "")
                            if preview:
                                data["result_preview"] = str(preview)[:200]
                        ev = AgentEvent(type="background_task", data=data)
                        self.emit(ev)
                        if self._current_run_queue is not None:
                            self._current_run_queue.put(ev)
                        if rec.kind == "subagent" and rec.status in ("queued", "cancelled"):
                            sub_ev = AgentEvent(
                                type="subagent_event",
                                data={
                                    "id": rec.task_id,
                                    "title": task_preview or role_name or rec.name,
                                    "role": role_name or rec.name,
                                    "prompt": str(payload_dict.get("task") or "")[:300],
                                    "status": "in_progress" if rec.status == "queued" else "failed",
                                    "background": True,
                                    "depth": int(depth or 0) + 1,
                                    "elapsed": "0s",
                                },
                            )
                            self.emit(sub_ev)
                            if self._current_run_queue is not None:
                                self._current_run_queue.put(sub_ev)
                    rt_cfg = load_runtime_config(self.workspace)
                    bg_concurrency = int((rt_cfg.get("agent") or {}).get("background_max_concurrency", 4))
                    bg_engine = TaskEngine(
                        max_concurrency=bg_concurrency, timeout=float("inf"),
                        on_task_updated=_on_bg_update)
                    self._bg_engines[engine_key] = bg_engine
                contextual_message = self.repo.build_contextual_prompt(message, sid)
                harness, _ = build_harness(
                    workspace=self.workspace,
                    model_name=model_name or self.current_model,
                    event_emitter=_emit_to_dashboard,
                    hitl_approver=_hitl_approver,
                    background_engine=bg_engine,
                    sandbox_kind=self.current_sandbox,
                )
                res = harness.run(contextual_message)
                if res.status in ("model_error", "protocol_errors", "loop_detected") and res.text:
                    q.put(AgentEvent(type="error", data={"kind": res.status, "message": res.text}))
                elif not getattr(harness.config, "event_emitter", None):
                    q.put(AgentEvent(type="final", data={"status": res.status, "text": res.text, "steps": res.steps}))
            except Exception as exc:
                logger.error("Harness run error: %s", exc, exc_info=True)
                q.put(AgentEvent(type="error", data={"kind": "harness", "message": str(exc)}))
            finally:
                q.put(None)

        if self._run_lock.acquire(blocking=False):
            try:
                threading.Thread(target=_worker, daemon=True, name="HarnessTask").start()
                assistant_text = ""
                while True:
                    try:
                        item: Optional[AgentEvent] = await asyncio.get_event_loop().run_in_executor(
                            None, lambda: q.get(timeout=180)
                        )
                    except Exception:
                        item = None
                    if item is None:
                        break
                    if item.type == "final":
                        assistant_text = item.data.get("text", "")
                    elif item.type == "message_chunk":
                        assistant_text += item.data.get("chunk", "")
                    yield f"data: {json.dumps(item.to_dict())}\n\n"
                if assistant_text:
                    self.repo.record_turn(sid, "assistant", assistant_text)
            finally:
                self._current_run_queue = None
                self._run_lock.release()
                if assistant_text:
                    self._maybe_auto_sweep(message)
        else:
            yield f"data: {json.dumps(AgentEvent(type='error', data={'message': 'Another Harness task is currently running.'}).to_dict())}\n\n"

    def resolve_browser_selector(self, query: str, snapshot: Dict[str, Any], model_name: Optional[str] = None) -> Dict[str, Any]:
        from Application.Agents.AutomationBuilder.selector_resolver import resolve_selector_with_harness
        return resolve_selector_with_harness(query=query, snapshot=snapshot, model_name=model_name or self.current_model)

    def heal_browser_step(
        self,
        failed_step: Dict[str, Any],
        error: str,
        fingerprint: Optional[Dict[str, Any]],
        snapshot: Dict[str, Any],
        model_name: Optional[str] = None,
    ) -> Dict[str, Any]:
        from Application.SelfHealing.browser_healer import heal_step_with_harness
        return heal_step_with_harness(
            failed_step=failed_step,
            error=error,
            fingerprint=fingerprint or {},
            snapshot=snapshot,
            model_name=model_name or self.current_model,
        )

    def explore_browser_step(
        self,
        goal: str,
        history: list,
        snapshot: Dict[str, Any],
        model_name: Optional[str] = None,
    ) -> Dict[str, Any]:
        from Application.Agents.AutomationBuilder.selector_resolver import plan_exploration_step_with_harness
        return plan_exploration_step_with_harness(
            goal=goal,
            history=history,
            snapshot=snapshot,
            model_name=model_name or self.current_model,
        )

    def _skill_hub(self):
        from Application.Skills import SkillHub, default_harness_skills_dir
        return SkillHub(target_skills_dir=default_harness_skills_dir())

    def list_skills(self) -> Dict[str, Any]:
        hub = self._skill_hub()
        installed = [
            {"name": s.name, "description": s.description, "path": str(s.skill_md)}
            for s in hub.registry.list()
        ]
        return {
            "success": True,
            "skills_dir": str(hub.target_dir),
            "installed": installed,
            "sources": hub.load_curated_sources(),
        }

    def find_skills(self, query: str, include_remote: bool = True, owner: str = "") -> Dict[str, Any]:
        return {"success": True, **self._skill_hub().search(query=query, include_remote=include_remote, owner=owner)}

    def install_skill(self, source: str, skill_name: str = "") -> Dict[str, Any]:
        return self._skill_hub().install(source=source, skill_name=skill_name)

    def _harness_tree(self):
        from Application.ContextMgmt.HarnessTree import HarnessTree
        t = HarnessTree(self.harness_dir)
        t.ensure_layout()
        return t

    def get_adapt_status(self) -> Dict[str, Any]:
        from Application.Adaptation.Ledger.RunLedger import RunLedger
        tree = self._harness_tree()
        adapt_root = tree.agents_dir / ".harness" / "adaptation"
        runs_dir = adapt_root / "runs"
        ledger_rows = []
        if runs_dir.is_dir():
            for lp in sorted(runs_dir.glob("*/ledger.jsonl")):
                ledger_rows.extend(RunLedger(lp).read_all(limit=40))
        adapt_cfg = (load_runtime_config(self.workspace).get("adaptation") or {})
        return {
            "success": True,
            "activeVersion": tree.active_version(),
            "versions": tree.list_versions(),
            "editableFiles": sorted(tree.collect_editable_files().keys()),
            "isAdapting": bool(getattr(self, "_adapting", False)),
            "lastAdaptResult": getattr(self, "_last_adapt_result", None),
            "ledger": ledger_rows[-40:],
            "autoSweepEnabled": bool(adapt_cfg.get("auto_sweep_enabled", True)),
            "adaptEvery": int(adapt_cfg.get("adapt_every", 2)),
            "autoPromote": bool(adapt_cfg.get("auto_promote", True)),
            "adaptMode": str(adapt_cfg.get("mode", "parallel")),
            "adaptK": int(adapt_cfg.get("k", 1)),
            "chatsSinceLastSweep": self._completed_chats_since_sweep,
        }

    def _maybe_auto_sweep(self, last_message: str = "") -> None:
        adapt_cfg = (load_runtime_config(self.workspace).get("adaptation") or {})
        if not bool(adapt_cfg.get("auto_sweep_enabled", True)):
            return
        if getattr(self, "_adapting", False):
            return
        self._completed_chats_since_sweep += 1
        every_n = max(1, int(adapt_cfg.get("adapt_every", 2)))
        if self._completed_chats_since_sweep < every_n:
            return
        self._completed_chats_since_sweep = 0
        self.start_adapt_sweep(
            mode=str(adapt_cfg.get("mode", "parallel")),
            k=int(adapt_cfg.get("k", 1)),
            max_tasks=1,
            auto_promote=bool(adapt_cfg.get("auto_promote", True)),
            task_instruction=last_message.strip()[:500] if last_message and len(last_message.strip()) >= 8 else "",
        )

    def get_adapt_library(self) -> Dict[str, Any]:
        tree = self._harness_tree()
        lib_root = tree.agents_dir / ".harness" / "adaptation" / "library"
        entries = []
        if lib_root.is_dir():
            for notes_file in sorted(lib_root.rglob("notes.md")):
                task_dir = notes_file.parent
                cand_dir = task_dir / "harness"
                entries.append({
                    "domain": task_dir.parent.parent.name if task_dir.parent.parent else "session",
                    "taskId": task_dir.name,
                    "candidateDir": str(cand_dir),
                    "notes": notes_file.read_text(encoding="utf-8", errors="replace")[:600],
                    "files": [
                        p.relative_to(cand_dir).as_posix()
                        for p in cand_dir.rglob("*") if p.is_file()
                    ] if cand_dir.is_dir() else [],
                })
        return {"success": True, "entries": entries[-30:]}

    def start_adapt_sweep(
        self,
        mode: str = "parallel",
        k: int = 1,
        max_tasks: int = 1,
        auto_promote: bool = False,
        task_instruction: str = "",
    ) -> Dict[str, Any]:
        if getattr(self, "_adapting", False):
            return {"success": False, "error": "Harness² adaptation sweep already running."}
        self._adapting = True
        self.emit(AgentEvent(type="adapt_started", data={"mode": mode, "k": k}))

        def _bg():
            try:
                from Application.Adaptation.AdaptationEngine import AdaptationEngine
                from Application.Adaptation.Config.SweepConfig import SweepConfig
                from Application.Agents.AgentConfig import AgentConfig
                from Application.Benchmarks.BenchmarkAdapter import BenchmarkTask
                from Application.Benchmarks.SessionBenchmarkAdapter import SessionBenchmarkAdapter
                from Application.Paths import state_dir
                from Application.Tools.Toolset import coding_tools
                from Webserver.HarnessBuilder import resolve_model

                tree = self._harness_tree()
                model = resolve_model(self.current_model)
                adapt_out = tree.agents_dir / ".harness" / "adaptation"
                runs_path = state_dir(self.workspace) / "memory" / "runs.jsonl"

                class _SingleTaskAdapter(SessionBenchmarkAdapter):
                    def tasks(self, split: str = "all"):
                        if task_instruction.strip():
                            return [BenchmarkTask(
                                task_id=f"live-{int(time.time())}",
                                domain="live",
                                instruction=task_instruction.strip(),
                                source_root=self.runs_path.parent,
                            )]
                        return super().tasks(split=split)

                adapter = _SingleTaskAdapter(runs_path, self.workspace, model, judge_model=model)
                if not adapter.tasks():
                    self._last_adapt_result = {"success": False, "error": "No tasks in runs.jsonl or prompt provided."}
                    return

                rt_cfg = load_runtime_config(self.workspace)
                adapt_cfg = rt_cfg.get("adaptation") or {}
                agent_cfg = rt_cfg.get("agent") or {}
                eff_mode = mode or str(adapt_cfg.get("mode", "parallel"))
                eff_k = max(1, int(k or adapt_cfg.get("k", 1)))
                eff_auto = bool(adapt_cfg.get("auto_promote", False)) if auto_promote is None else bool(auto_promote)
                preset_name = str(agent_cfg.get("preset", "full"))

                cfg = SweepConfig(
                    adapter,
                    self.workspace,
                    adapt_out,
                    k=eff_k,
                    mode=eff_mode if eff_mode in ("parallel", "sequential") else "parallel",
                    agent_config=AgentConfig(
                        max_steps=adapt_cfg.get("max_steps"),
                        context_budget=int(adapt_cfg.get("context_budget", 32768)),
                        preset=preset_name,
                        interactive=False,
                        memory=False,
                    ),
                )
                engine = AdaptationEngine(cfg, model, model, tools=coding_tools(preset_name), auto_promote=eff_auto)
                rows = engine.run(max_tasks=max(1, int(max_tasks)))
                self._last_adapt_result = {
                    "success": True,
                    "rows": [
                        {"taskId": r.task_id, "domain": r.domain, "status": r.status, "chosen": r.chosen_label, "notes": r.notes}
                        for r in rows
                    ],
                }
            except Exception as exc:
                logger.error("Harness² adapt sweep error: %s", exc, exc_info=True)
                self._last_adapt_result = {"success": False, "error": str(exc)}
            finally:
                self._adapting = False
                self.emit(AgentEvent(type="adapt_completed", data=self._last_adapt_result or {"success": False}))

        threading.Thread(target=_bg, daemon=True, name="HarnessSquareAdapt").start()
        return {"success": True, "status": "started", "mode": mode, "k": k}

    def promote_adapt_candidate(self, candidate_dir: str, reason: str = "", notes: str = "") -> Dict[str, Any]:
        from Application.Adaptation.Library.PromotionManager import PromotionManager
        return PromotionManager(self._harness_tree()).promote(Path(candidate_dir), reason=reason, notes=notes)

    def rollback_adapt(self, version: Optional[str] = None) -> Dict[str, Any]:
        from Application.Adaptation.Library.PromotionManager import PromotionManager
        return PromotionManager(self._harness_tree()).rollback(target_version=version)

    def get_config(self) -> Dict[str, Any]:
        return {
            "success": True,
            "runtime": load_runtime_config(self.workspace),
            "roster": load_agent_roster(self.workspace),
            "activeModel": self.current_model,
            "activeSandbox": self.current_sandbox,
        }

    def update_config(self, updates: Dict[str, Any], scope: str = "global") -> Dict[str, Any]:
        target_ws = self.workspace if scope == "workspace" else None
        merged = save_runtime_config(updates or {}, workspace=target_ws)
        if "default_model" in (updates or {}):
            self.current_model = str(merged.get("default_model") or self.current_model)
        agent_updates = (updates or {}).get("agent") or {}
        if "sandbox" in agent_updates:
            self.set_sandbox(str(agent_updates["sandbox"]))
        return {"success": True, "runtime": merged, "activeModel": self.current_model, "activeSandbox": self.current_sandbox}

    def get_roster(self) -> Dict[str, Any]:
        return {"success": True, "roster": load_agent_roster(self.workspace)}

    def update_roster(self, roster: Dict[str, Dict[str, Any]], scope: str = "global") -> Dict[str, Any]:
        target_ws = self.workspace if scope == "workspace" else None
        saved = save_agent_roster(roster or {}, workspace=target_ws)
        return {"success": True, "roster": saved}
