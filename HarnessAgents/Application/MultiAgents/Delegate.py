from __future__ import annotations

from typing import TYPE_CHECKING, Any

from Application.Agents.AgentConfig import AgentConfig
from Application.Agents.AgentResult import AgentResult
from Application.HITL.Permission import Risk
from Application.Tools.BaseTool import ToolOutput

if TYPE_CHECKING:
    from Application.Tools.Registry import ToolRegistry

_SUMMARY_CAP = 4000


def delegate_tools() -> "ToolRegistry":
    from Application.Memory.MemoryTools import register_memory_tools
    from Application.Tools.Toolset import coding_tools
    registry = coding_tools("minimal")
    registry.discard("edit_file")
    register_memory_tools(registry)
    return registry


class DelegateAgent:
    def __init__(self, agent: Any, max_steps: int = 15):
        self.parent = agent
        self.max_steps = max_steps
        self._tools = None

    @property
    def tools(self):
        if self._tools is None:
            self._tools = delegate_tools()
        return self._tools

    def run(self, task: str) -> AgentResult:
        from Application.Agents.Harness import Harness
        config = AgentConfig(max_steps=self.max_steps,
                             sandbox=self.parent.config.sandbox,
                             preset="minimal",
                             context_budget=self.parent.config.context_budget,
                             allow_delegate=False)
        child = Harness(model=self.parent.model,
                        workspace=self.parent.workspace,
                        config=config,
                        tools=self.tools,
                        sandbox=self.parent.sandbox,
                        policy=self.parent.policy,
                        log=self.parent.log)
        child.state.memory = self.parent.state.memory
        child.state.run_memory = self.parent.state.run_memory
        return child.run(task)


def register_delegate_tools(tool_registry, agent: Any, max_steps: int = 15) -> None:
    delegate = DelegateAgent(agent, max_steps)

    def delegate_task(task: str) -> ToolOutput:
        """Run a self-contained subtask in a fresh child agent and return its summary.

        Args:
            task: The subtask, e.g. "find every usage of rate limiting in src/".
        """
        result = delegate.run(task)
        text = result.text.strip() or "(no summary)"
        if len(text) > _SUMMARY_CAP:
            text = text[:_SUMMARY_CAP] + "\n[... truncated]"
        return ToolOutput(f"[delegate {result.status} after {result.steps} steps]\n{text}")

    tool_registry.register(delegate_task, name="delegate", risk=Risk.WORKSPACE_WRITE)
