from __future__ import annotations

import json
import re
import time
from pathlib import Path

from Application.Agents.AgentConfig import AgentConfig
from Application.Agents.AgentResult import AgentResult
from Application.Agents.AgentState import AgentState
from Application.ContextMgmt.Builder import Context, ContextBuilder, repo_section
from Application.ContextMgmt.Compaction import extractive_summary, plan_compaction
from Application.ContextMgmt.Truncation import truncate_output
from Application.HITL.Permission import Risk
from Application.HITL.Policy import PermissionPolicy, console_approver, deny_all
from Application.Injections.EnvironmentContext import environment_section
from Application.LLM.Model import ModelProvider, with_retries
from Application.Memory.ProjectMemory import ProjectMemory, memory_section
from Application.Memory.RunMemory import RunMemory
from Application.Planning.Plan import Plan
from Application.Sandbox.Process import Limits
from Application.Sandbox.Sandbox import Sandbox
from Application.Services.Tracing import Tracer
from Application.Storage.EventLog import EventLog
from Application.Tools.BaseTool import ToolContext, ToolOutput
from Application.Tools.FilesystemTools import FileTracker
from Application.Tools.Registry import ToolRegistry, format_call_errors
from Application.Tools.Toolset import coding_tools
from Application.Types.Messages import Message, ModelError, ModelResponse, ToolCall

_RISK_BY_NAME = {r.name.lower(): r for r in Risk}


class Harness:
    def __init__(self, model: ModelProvider, workspace: str | Path,
                 config: AgentConfig | None = None,
                 tools: ToolRegistry | None = None,
                 sandbox: Sandbox | None = None,
                 policy: PermissionPolicy | None = None,
                 builder: ContextBuilder | None = None,
                 log: EventLog | None = None,
                 tracer: Tracer | None = None,
                 summarizer=None,
                 agent_memory=None):
        self.model = model
        self.workspace = Path(workspace).resolve()
        self.config = config or AgentConfig()
        self.sandbox = sandbox or self._make_sandbox()
        self.tools = tools or coding_tools(self.config.preset)
        from Application.HITL.Policy import (PermissionPolicy, deny_all,
                                             make_console_approver, PermissionStore)
        from Application.Paths import state_dir
        approver = deny_all
        if self.config.interactive:
            store = PermissionStore(state_dir(self.workspace) / "permissions.json")
            approver = make_console_approver(store)
        self.policy = policy or PermissionPolicy(
            auto_approve=_RISK_BY_NAME.get(self.config.auto_approve, Risk.WORKSPACE_WRITE),
            approver=approver,
            deny_above=_RISK_BY_NAME.get(self.config.deny_above, Risk.DANGEROUS))
        self.log = log or EventLog()
        self.tracer = tracer or Tracer()
        self.summarizer = summarizer or extractive_summary
        self.state = AgentState(workspace=self.workspace)
        self.state.plan = Plan()
        from Application.Paths import state_dir
        mem_dir = state_dir(self.workspace) / "memory"
        self.memory = ProjectMemory(mem_dir / "facts.json")
        self.run_memory = RunMemory(mem_dir / "runs.jsonl")
        self.state.memory = self.memory
        self.state.run_memory = self.run_memory
        self.history: list[tuple[int, Message]] = []
        from Application.Skills.SkillTools import register_skill_tools, skills_section
        if builder is None:
            sections = {"repo": repo_section(),
                        "environment": environment_section,
                        "memory": memory_section(self.memory, self.run_memory),
                        "skills": skills_section}
            builder = ContextBuilder(sections=sections)
        self.builder = builder
        from Application.Memory.MemoryTools import register_memory_tools
        register_memory_tools(self.tools)
        register_skill_tools(self.tools)
        if self.config.allow_delegate:
            from Application.MultiAgents.Delegate import register_delegate_tools
            from Application.MultiAgents.DeepAgents import register_deep_agent_tools
            register_delegate_tools(self.tools, self)
            event_emitter = getattr(self.config, "event_emitter", None)
            register_deep_agent_tools(self.tools, self, event_emitter=event_emitter)
        self.memory_bridge = None
        if agent_memory is not None or self.config.memory:
            from Application.Memory.AgentMemory import AgentMemory
            from Application.Memory.Integration.MemoryBridge import MemoryBridge
            store = self.config.memory_path or str(
                MemoryBridge.default_store_path(self.workspace))
            mem = agent_memory or (AgentMemory.load(store) if Path(store).exists()
                                   else AgentMemory())
            self.memory_bridge = MemoryBridge.attach(self, mem, store_path=store)
        self.ctx = ToolContext(workspace=self.workspace, sandbox=self.sandbox,
                               files=FileTracker(), state=self.state)
        self._call_count = 0
        self._call_seq = 0

    def _emit(self, event_type: str, data: dict) -> None:
        """Emits real-time agent execution events to AgentDashboard via config.event_emitter."""
        emitter = getattr(self.config, "event_emitter", None)
        if emitter and callable(emitter):
            try:
                emitter(event_type, data)
            except Exception:
                pass

    def _limits(self) -> Limits:
        return Limits()

    def _make_sandbox(self) -> Sandbox:
        limits = self._limits()
        kind = self.config.sandbox
        if kind == "docker":
            from Application.Sandbox.Sandbox import DockerSandbox
            return DockerSandbox(self.workspace, image=self.config.sandbox_image,
                                 limits=limits)
        from Application.Sandbox.Sandbox import LocalSandbox
        return LocalSandbox(self.workspace, limits=limits,
                            copy_to_temp=self.config.sandbox_copy)

    def _append_message(self, seq: int, msg: Message) -> None:
        self.history.append((seq, msg))

    def _build_context(self, step: int) -> Context:
        messages = [m for _, m in self.history]
        context = self.builder.build(self.state, messages, self.tools.schemas())
        if context.tokens <= self.config.context_budget:
            return context
        target = int(self.config.context_budget * self.config.compact_to)
        plan = after = None
        for keep in range(self.config.keep_recent_turns, 0, -1):
            plan = plan_compaction(messages, keep, self.summarizer)
            if plan is None:
                continue
            summary_msg = Message("user", plan.summary)
            after = self.builder.build(self.state, [summary_msg] + messages[plan.cut:],
                                       self.tools.schemas())
            if after.tokens <= target:
                break
        if plan is None or after is None:
            return context
        kept_from = self.history[plan.cut][0]
        ev = self.log.append("Compaction", step, summary=plan.summary,
                             kept_from_seq=kept_from, dropped_messages=plan.dropped,
                             tokens_before=context.tokens, tokens_after=after.tokens)
        self.history = [(ev.seq, summary_msg)] + self.history[plan.cut:]
        return after

    def _call_model(self, context: Context, step: int) -> ModelResponse:
        self._call_count += 1
        with self.tracer.span("model", getattr(self.model, "name", "model"), step) as span:
            def call():
                return self.model.complete(context.messages, context.tools)
            try:
                resp = with_retries(call, max_retries=self.config.model_retries)
            except ModelError:
                raise
            except Exception as e:
                raise ModelError(str(e)) from e
            span.extra["usage"] = {"prompt": resp.usage.prompt_tokens,
                                   "completion": resp.usage.completion_tokens}
            span.extra["context"] = context.breakdown
            span.ok = not resp.parse_errors
            return resp

    def _truncate_observation(self, content: str) -> str:
        trunc = truncate_output(content, max_lines=self.config.max_observation_lines)
        return trunc.text

    def _run_tool(self, call: ToolCall, step: int) -> bool:
        self.log.append("ToolCall", step, id=call.id, name=call.name, arguments=call.arguments)
        args = call.arguments or {}

        # ── 1. Plan checklist update (emits live Devin checklist card) ───────────
        if call.name == "update_plan":
            items = args.get("items") or []
            steps = []
            for i, raw in enumerate(items):
                raw_str = str(raw).strip()
                st = "pending"
                title = raw_str
                if raw_str.startswith("[x]") or raw_str.startswith("[X]") or raw_str.startswith("✔") or raw_str.startswith("✓"):
                    st = "done"
                    title = re.sub(r"^(\[[xX]\]|[✔✓])\s*", "", raw_str).strip()
                elif raw_str.startswith("[>]") or raw_str.startswith(">") or raw_str.startswith("::") or raw_str.startswith("⠿"):
                    st = "in_progress"
                    title = re.sub(r"^(\[>\]|[>::⠿])\s*", "", raw_str).strip()
                elif raw_str.startswith("[-]"):
                    st = "skipped"
                    title = re.sub(r"^(\[-\])\s*", "", raw_str).strip()
                elif raw_str.startswith("[ ]"):
                    st = "pending"
                    title = re.sub(r"^(\[ \])\s*", "", raw_str).strip()
                steps.append({"id": f"step_{i+1}", "title": title, "status": st})

            focus = next((s["title"] for s in steps if s["status"] == "in_progress"), "")
            if not focus and steps:
                focus = steps[0]["title"]

            elapsed_sec = int(time.time() - getattr(self, "_start_time", time.time()))
            mins = elapsed_sec // 60
            secs = elapsed_sec % 60
            elapsed_str = f"{mins}m {secs:02d}s"

            self._emit("checklist_update", {
                "steps": steps,
                "focus": focus,
                "elapsed": elapsed_str,
                "total": len(steps),
                "completed": sum(1 for s in steps if s["status"] == "done")
            })

            # Execute plan update in agent state
            out = self.tools.execute(call, self.ctx)
            content = out.content if isinstance(out, ToolOutput) else str(out)
            ev = self.log.append("ToolResult", step, id=call.id, name=call.name,
                                content=content, is_error=False)
            self._append_message(ev.seq, Message("tool", content, tool_call_id=call.id, name=call.name))
            return False

        # ── 2. Display formatting for commands, browser & MCP ────────────────────
        if call.name in ("read_file", "view_file", "read"):
            file_name = Path(str(args.get("path", "file"))).name
            line_str = f"#L{args.get('line', '')}" if args.get("line") else ""
            display_cmd = f"read {file_name} {line_str}".strip()
            self._emit("file_read", {"action": "Read", "file": file_name, "line": line_str})
        elif "agent-browser" in call.name:
            sub = call.name.replace("mcp_agent-browser_", "").replace("agent_browser_", "")
            target = args.get("url") or args.get("selector") or args.get("text") or args.get("key") or ""
            display_cmd = f"browser {sub} {target}".strip()
        elif "aspose" in call.name or "cells" in call.name:
            sub = call.name.split("_")[-1]
            target = args.get("file_path") or args.get("path") or args.get("sheet_name") or ""
            display_cmd = f"aspose-cells {sub} {target}".strip()
        elif call.name in ("run_command", "bash", "execute_command", "sh"):
            display_cmd = args.get("command") or "shell"
        else:
            display_cmd = args.get("command") or f"{call.name} {args.get('path', '')}".strip()

        self._emit("command_exec", {
            "command": display_cmd,
            "cwd": f"...\\{self.workspace.name}",
            "output": "",
            "status": "Executing..",
            "sandbox": getattr(self.sandbox, "name", "local")
        })

        errors = self.tools.validate(call)
        if errors:
            out = ToolOutput(format_call_errors(call, errors), is_error=True)
        else:
            risk = self.tools[call.name].risk_for(call.arguments)
            decision = self.policy.check(call.name, call.arguments, risk)
            if risk > Risk.READ or not decision.allowed:
                self.log.append("Approval", step, id=call.id, name=call.name,
                                risk=risk.name, allowed=decision.allowed,
                                asked=decision.asked, reason=decision.reason)
                if not decision.allowed:
                    self._emit("hitl_request", {
                        "actionId": call.id,
                        "toolName": call.name,
                        "arguments": call.arguments,
                        "command": display_cmd,
                        "risk": risk.name,
                        "diff_preview": json.dumps(call.arguments or {}, indent=2, default=str)[:2000],
                        "description": f"Action '{call.name}' requires permission ({risk.name}). {decision.reason or ''}"
                    })
            if not decision.allowed:
                out = ToolOutput(f"Permission denied for {call.name} ({risk.name}): {decision.reason}. "
                                 "Choose a different approach.", is_error=True)
            else:
                with self.tracer.span("tool", call.name, step) as span:
                    out = self.tools.execute(call, self.ctx)
                    span.ok = not out.is_error
                    if isinstance(out, ToolOutput):
                        out.content = self._truncate_observation(out.content)
        content = out.content if isinstance(out, ToolOutput) else str(out)
        is_error = out.is_error if isinstance(out, ToolOutput) else False
        key = "consecutive_tool_errors"
        self.state.extra[key] = (self.state.extra.get(key, 0) + 1) if is_error else 0
        ev = self.log.append("ToolResult", step, id=call.id, name=call.name,
                            content=content, is_error=is_error)
        self._append_message(ev.seq, Message("tool", content,
                                             tool_call_id=call.id, name=call.name))

        self._emit("command_exec", {
            "command": display_cmd,
            "cwd": f"...\\{self.workspace.name}",
            "output": content[:3000],
            "status": "Error" if is_error else "Completed",
            "sandbox": getattr(self.sandbox, "name", "local")
        })
        return bool(errors)

    def _dedupe_call_ids(self, response: ModelResponse, step: int) -> None:
        for c in response.tool_calls:
            self._call_seq += 1
            c.id = f"call_{self._call_seq:04d}"

    def _record_run(self, status: str, text: str, step: int) -> None:
        files: list[str] = []
        try:
            import subprocess
            out = subprocess.run(["git", "status", "--short"], cwd=self.workspace,
                                 capture_output=True, text=True, timeout=10)
            files = [l[3:] for l in out.stdout.splitlines() if l.strip()]
        except Exception:
            pass
        self.run_memory.record(self.state.task, status, step,
                               files_changed=files, summary=text)

    def _finish(self, status: str, text: str, step: int) -> AgentResult:
        self.log.append("Final", step, status=status, text=text)
        try:
            self._record_run(status, text, step)
        except Exception:
            pass
        self._emit("final", {"status": status, "text": text, "steps": step})
        self._emit("done", {"status": status, "text": text, "steps": step})
        return AgentResult(status=status, text=text, steps=step,
                           trace_summary=self.tracer.summary())

    def run(self, task: str) -> AgentResult:
        import time
        self._start_time = time.time()
        from Application.Planning.Plan import Plan
        self.state.plan = Plan()
        self.state.extra["consecutive_tool_errors"] = 0
        self.state.task = task
        self._emit("task_start", {"task": task, "workspace": str(self.workspace)})
        self._emit("sandbox_status", {
            "kind": getattr(self.sandbox, "name", "local"),
            "workspace": str(self.workspace),
            "limits": {
                "timeout_s": getattr(self.sandbox.limits, "timeout_s", 60.0),
                "memory_mb": getattr(self.sandbox.limits, "memory_mb", 2048),
                "network": getattr(self.sandbox.limits, "network", False),
            },
            "active": True
        })
        self._append_message(self.log.append("UserMessage", 0, content=task).seq,
                             Message("user", task))
        from Application.Tools.GitTools import create_checkpoint, is_repo
        if self.config.checkpoint_on_start and is_repo(self.workspace):
            try:
                sha = create_checkpoint(self.workspace, "start of run")
                self.log.append("Checkpoint", 0, sha=sha, label="start of run")
            except Exception:
                pass

        protocol_errors = 0
        for step in range(1, self.config.max_steps + 1):
            self.state.step = step
            context = self._build_context(step)
            try:
                response = self._call_model(context, step)
            except ModelError as e:
                self.log.append("Error", step, kind="model", message=str(e))
                return self._finish("model_error", str(e), step)
            self._dedupe_call_ids(response, step)
            ev = self.log.append("ModelResponse", step, text=response.text,
                                 tool_calls=[{"id": c.id, "name": c.name,
                                              "arguments": c.arguments}
                                             for c in response.tool_calls],
                                 parse_errors=response.parse_errors,
                                 usage={"prompt": response.usage.prompt_tokens,
                                        "completion": response.usage.completion_tokens},
                                 context=context.breakdown)
            self._append_message(ev.seq, response.to_message())

            reasoning = getattr(response, "raw", "") or ""
            has_streaming = getattr(self.model, "on_stream", None) is not None
            if reasoning and not has_streaming:
                self._emit("thought_block", {"chunk": str(reasoning), "thoughtText": str(reasoning), "duration": step})
            elif response.text and not response.final and not has_streaming:
                self._emit("thought_block", {"chunk": response.text, "thoughtText": response.text, "duration": step})

            if response.final:
                if response.text and not has_streaming:
                    self._emit("message_chunk", {"chunk": response.text})
                return self._finish("done", response.text, step)

            step_had_protocol_error = bool(response.parse_errors)
            for call in response.tool_calls:
                step_had_protocol_error |= self._run_tool(call, step)
            if response.parse_errors:
                feedback = format_call_errors(None, response.parse_errors)
                ev = self.log.append("UserMessage", step, content=feedback, kind="feedback")
                self._append_message(ev.seq, Message("user", feedback))

            sig_counts = self.state.extra.setdefault("call_signatures", {})
            for call in response.tool_calls:
                sig = call.name + "|" + json.dumps(call.arguments, sort_keys=True,
                                                 default=str)[:400]
                sig_counts[sig] = sig_counts.get(sig, 0) + 1
            top_repeat = max(sig_counts.values()) if sig_counts else 0
            if top_repeat >= 8:
                return self._finish("loop_detected",
                                    "identical tool call repeated too many times", step)

            nudge = None
            if top_repeat >= 3:
                nudge = (f"Loop alert: the same tool call has now been made {top_repeat} times "
                         "with identical arguments. Do not repeat it — use the results you "
                         "already have, try a different approach, or report the blocker.")
            if nudge is None and response.tool_calls and not response.final:
                from Application.Planning.Workflow import workflow_nudge
                nudge = workflow_nudge(self.state, step, self.config.max_steps,
                                       self.state.extra.get("consecutive_tool_errors", 0))
            if nudge:
                ev = self.log.append("UserMessage", step, content=nudge, kind="feedback")
                self._append_message(ev.seq, Message("user", nudge))

            protocol_errors = protocol_errors + 1 if step_had_protocol_error else 0
            if protocol_errors >= self.config.max_protocol_errors:
                return self._finish("protocol_errors",
                                    "too many malformed tool calls in a row", step)
        return self._finish("max_steps", "step budget exhausted", self.config.max_steps)
