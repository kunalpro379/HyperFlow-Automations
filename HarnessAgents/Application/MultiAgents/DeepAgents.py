"""
Deep Agents Asynchronous Multi-Agent Orchestration for Hyperflow Harness.
Enables running multiple subagents concurrently, streaming real-time checklist
progress, tool coordination, and task synchronization.
"""

from __future__ import annotations

import asyncio
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional

from Application.Agents.AgentConfig import AgentConfig
from Application.Agents.AgentResult import AgentResult
from Application.HITL.Permission import Risk
from Application.Tools.BaseTool import ToolOutput


@dataclass
class SubAgentTask:
    id: str
    title: str
    role: str
    prompt: str
    status: str = "pending"  # "pending" | "in_progress" | "done" | "failed"
    result: Optional[str] = None
    started_at: Optional[float] = None
    completed_at: Optional[float] = None


class DeepAgentOrchestrator:
    """
    Orchestrates asynchronous parallel execution of specialized subagents,
    emitting live checklist updates to the UI in real time.
    """

    def __init__(self, parent_agent: Any, event_emitter: Optional[Callable[[str, Dict[str, Any]], Any]] = None):
        self.parent = parent_agent
        self.event_emitter = event_emitter
        self.active_tasks: List[SubAgentTask] = []
        self.current_focus: str = ""
        self.start_time: float = time.time()

    def _emit_checklist(self, focus: Optional[str] = None) -> None:
        if focus:
            self.current_focus = focus
        if not self.event_emitter:
            return

        elapsed_sec = int(time.time() - self.start_time)
        mins = elapsed_sec // 60
        secs = elapsed_sec % 60
        elapsed_str = f"{mins}m {secs:02d}s"

        steps = [
            {
                "id": t.id,
                "title": t.title,
                "status": t.status,
                "role": t.role
            }
            for t in self.active_tasks
        ]

        payload = {
            "steps": steps,
            "focus": self.current_focus,
            "elapsed": elapsed_str,
            "total": len(self.active_tasks),
            "completed": sum(1 for t in self.active_tasks if t.status == "done")
        }

        try:
            res = self.event_emitter("checklist_update", payload)
            if asyncio.iscoroutine(res):
                asyncio.create_task(res)
        except Exception:
            pass

    def run_subagent_worker(self, task: SubAgentTask) -> SubAgentTask:
        """Executes a single subagent run synchronously in its own thread."""
        task.status = "in_progress"
        task.started_at = time.time()
        self._emit_checklist(focus=f"Subagent '{task.role}': {task.title}")
        if self.event_emitter:
            try:
                self.event_emitter("subagent_event", {
                    "id": task.id,
                    "title": task.title,
                    "role": task.role,
                    "prompt": task.prompt,
                    "status": "in_progress",
                    "elapsed": "0s"
                })
            except Exception:
                pass

        try:
            from Application.Agents.Harness import Harness
            from Application.Tools.Toolset import coding_tools

            sub_config = AgentConfig(
                max_steps=10,
                sandbox=self.parent.config.sandbox,
                preset="minimal",
                context_budget=4000,
                allow_delegate=False
            )
            sub_tools = coding_tools("minimal")

            sub_harness = Harness(
                model=self.parent.model,
                workspace=self.parent.workspace,
                config=sub_config,
                tools=sub_tools,
                sandbox=self.parent.sandbox,
                policy=self.parent.policy,
                log=self.parent.log
            )

            res = sub_harness.run(f"[{task.role}] {task.prompt}")
            task.result = res.text if res and hasattr(res, "text") else "Completed"
            task.status = "done" if res and res.status in ("done", "completed") else "done"
        except Exception as e:
            task.result = f"Error: {e}"
            task.status = "failed"
        finally:
            task.completed_at = time.time()
            elapsed_sec = int(task.completed_at - (task.started_at or task.completed_at))
            self._emit_checklist()
            if self.event_emitter:
                try:
                    self.event_emitter("subagent_event", {
                        "id": task.id,
                        "title": task.title,
                        "role": task.role,
                        "prompt": task.prompt,
                        "status": task.status,
                        "result": task.result,
                        "elapsed": f"{elapsed_sec}s"
                    })
                except Exception:
                    pass

        return task

    def run_parallel(self, tasks_data: List[Dict[str, str]], max_workers: int = 3) -> List[SubAgentTask]:
        """
        Fans out multiple subagent tasks asynchronously in parallel,
        streaming live checklist cards.
        """
        self.start_time = time.time()
        self.active_tasks = [
            SubAgentTask(
                id=f"agent_{i+1}",
                title=t.get("title") or t.get("task") or f"Task {i+1}",
                role=t.get("role") or "Specialist Agent",
                prompt=t.get("prompt") or t.get("task") or "",
                status="pending"
            )
            for i, t in enumerate(tasks_data)
        ]

        self._emit_checklist(focus=f"Spawning {len(self.active_tasks)} asynchronous subagents...")

        with ThreadPoolExecutor(max_workers=min(len(self.active_tasks), max_workers)) as executor:
            futures = {
                executor.submit(self.run_subagent_worker, task): task
                for task in self.active_tasks
            }
            for future in as_completed(futures):
                try:
                    future.result()
                except Exception:
                    pass

        self._emit_checklist(focus="All asynchronous subagents completed.")
        return self.active_tasks


def register_deep_agent_tools(tool_registry, parent_agent: Any, event_emitter: Optional[Callable] = None) -> None:
    """Registers fan_out_subagents and update_checklist tools on the Harness Agent."""
    orchestrator = DeepAgentOrchestrator(parent_agent, event_emitter)

    def run_deep_agents(tasks: list[dict], focus: str = "") -> ToolOutput:
        """Run multiple specialized subagents concurrently in parallel and stream their real-time checklist.

        Args:
            tasks: List of objects with keys {"title": str, "role": str, "prompt": str}
            focus: Description of the high-level objective
        """
        if not tasks:
            return ToolOutput("No subagent tasks provided.", is_error=True)

        if focus:
            orchestrator._emit_checklist(focus=focus)

        results = orchestrator.run_parallel(tasks)
        summary_lines = [f"### Deep Agents Parallel Run Results ({len(results)} tasks completed):"]
        for t in results:
            summary_lines.append(f"- **{t.title}** ({t.role}): {t.status} - {t.result[:120] if t.result else 'OK'}")

        return ToolOutput("\n".join(summary_lines))

    def update_checklist(steps: list[dict], focus: str = "") -> ToolOutput:
        """Updates the live checklist UI card shown to the user.

        Args:
            steps: List of objects with {"title": str, "status": "pending"|"in_progress"|"done"|"failed"}
            focus: Current active focus string
        """
        orchestrator.active_tasks = [
            SubAgentTask(
                id=f"step_{i+1}",
                title=s.get("title", f"Step {i+1}"),
                role=s.get("role", "Task"),
                prompt="",
                status=s.get("status", "pending")
            )
            for i, s in enumerate(steps)
        ]
        orchestrator._emit_checklist(focus=focus)
        return ToolOutput(f"Updated checklist with {len(steps)} steps.")

    tool_registry.register(run_deep_agents, name="run_deep_agents", risk=Risk.WORKSPACE_WRITE)
    tool_registry.register(update_checklist, name="update_checklist", risk=Risk.READ)
