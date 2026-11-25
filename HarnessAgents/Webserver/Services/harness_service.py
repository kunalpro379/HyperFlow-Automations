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

from Webserver.HarnessBuilder import build_harness
from Webserver.Models.schemas import AgentEvent, HitlAction
from Webserver.Repository.harness_repo import HarnessRepository

logger = logging.getLogger("Hyperflow.HarnessAgents.Webserver.Service")


class HarnessService:
    def __init__(self, harness_dir: Path, workspace_root: Path):
        self.harness_dir = harness_dir
        self.workspace = workspace_root
        self.current_model = os.environ.get("NEMOTRON_MODEL", "nvidia/nemotron-3-ultra-550b-a55b")
        self.current_sandbox = os.environ.get("HARNESS_SANDBOX", "local")
        self.repo = HarnessRepository(harness_dir / ".sessions")

        self.pending_hitl: Dict[str, HitlAction] = {}
        self.hitl_decisions: Dict[str, bool] = {}
        self.hitl_answers: Dict[str, str] = {}
        self.hitl_waiters: Dict[str, threading.Event] = {}

        self._subscribers: Set[asyncio.Queue] = set()
        self._loop: Optional[asyncio.AbstractEventLoop] = None
        self._current_run_queue: Optional[queue.Queue] = None
        self._run_lock = threading.Lock()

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
                    tool_name = action.arguments.get("command") or action.command or action.title
                    store.grant_tool(tool_name)
                except Exception as e:
                    logger.warning("Error saving always_allow grant: %s", e)
            self.hitl_decisions[action_id] = decision
            if answer is not None:
                self.hitl_answers[action_id] = answer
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
        contextual_message = self.repo.build_contextual_prompt(message, sid)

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
            )
            return self.request_hitl_approval(action)

        def _worker():
            try:
                harness, _ = build_harness(
                    workspace=self.workspace,
                    model_name=model_name or self.current_model,
                    event_emitter=_emit_to_dashboard,
                    hitl_approver=_hitl_approver,
                )
                res = harness.run(contextual_message)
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
        else:
            yield f"data: {json.dumps(AgentEvent(type='error', data={'message': 'Another Harness task is currently running.'}).to_dict())}\n\n"
