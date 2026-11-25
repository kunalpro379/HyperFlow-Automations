from __future__ import annotations

from typing import Any

from Application.Tools.BaseTool import ToolContext, ToolError, ToolOutput
from .ProjectMemory import ProjectMemory
from .RunMemory import RunMemory


def _memory(ctx: ToolContext) -> ProjectMemory:
    mem = getattr(ctx.state, "memory", None) if ctx.state else None
    if mem is None:
        raise ToolError("no memory attached to this agent")
    return mem


def remember(ctx: ToolContext, key: str, value: str,
             tags: list[str] | None = None) -> ToolOutput:
    """Save a fact to long-term project memory.

    Args:
        key: Short identifier for the fact, e.g. 'build-command'.
        value: The fact to remember.
        tags: Optional labels for later recall.
    """
    _memory(ctx).remember(key, value, tags)
    return ToolOutput(f"remembered {key!r}")


def recall(ctx: ToolContext, query: str = "", limit: int = 20) -> ToolOutput:
    """Search long-term project memory.

    Args:
        query: Text to match against keys, values and tags. Empty returns recent items.
        limit: Maximum items to return.
    """
    items = _memory(ctx).recall(query, limit)
    if not items:
        return ToolOutput("(memory is empty)")
    return ToolOutput("\n".join(f"- {i['key']}: {i['value']}" for i in items))


def forget(ctx: ToolContext, key: str) -> ToolOutput:
    """Delete a fact from long-term project memory.

    Args:
        key: The key passed to remember.
    """
    if _memory(ctx).forget(key):
        return ToolOutput(f"forgot {key!r}")
    return ToolOutput(f"no memory item with key {key!r}", is_error=True)


def past_runs(ctx: ToolContext, query: str = "", limit: int = 5) -> ToolOutput:
    """Recall summaries of previous agent runs on similar tasks.

    Args:
        query: Task text to match against past runs.
        limit: Maximum runs to return.
    """
    runs = getattr(ctx.state, "run_memory", None) if ctx.state else None
    if runs is None:
        raise ToolError("no run memory attached to this agent")
    items = runs.recall_similar(query or (ctx.state.task if ctx.state else ""), limit)
    if not items:
        return ToolOutput("(no similar past runs)")
    lines = []
    for r in items:
        lines.append(f"- [{r.get('status')}] {r.get('task', '')[:120]} "
                     f"steps={r.get('steps')} files={', '.join(r.get('files', [])[:6])}")
    return ToolOutput("\n".join(lines))


def register_memory_tools(registry) -> None:
    from Application.HITL.Permission import Risk
    registry.register(remember, risk=Risk.WORKSPACE_WRITE)
    registry.register(recall, risk=Risk.READ)
    registry.register(forget, risk=Risk.WORKSPACE_WRITE)
    registry.register(past_runs, risk=Risk.READ)
