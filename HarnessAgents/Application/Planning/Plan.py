from __future__ import annotations

import re
from dataclasses import dataclass, field

from Application.Tools.BaseTool import ToolContext, ToolError, ToolOutput

SYMBOL = {"pending": "[ ]", "in_progress": ">", "done": "[x]", "skipped": "[-]"}
MARKS = {"[ ]": "pending", "[>]": "in_progress", "[x]": "done", "[-]": "skipped"}


@dataclass
class PlanStep:
    title: str
    status: str = "pending"


@dataclass
class Plan:
    steps: list[PlanStep] = field(default_factory=list)

    def render(self) -> str:
        return "\n".join(f"{SYMBOL[s.status]} {s.title}" for s in self.steps) or "(no plan yet)"

    @property
    def current(self) -> PlanStep | None:
        return next((s for s in self.steps if s.status == "in_progress"), None)

    def set_from_lines(self, lines: list[str]) -> None:
        steps = []
        for raw in lines:
            m = re.match(r"^\s*(\[[ >x\-]\])\s*(.+)$", raw)
            if not m:
                raise ToolError(f"plan item {raw!r} must start with [ ], [>], [x] or [-]")
            steps.append(PlanStep(m.group(2).strip(), MARKS[m.group(1)]))
        if sum(s.status == "in_progress" for s in steps) > 1:
            raise ToolError("at most one plan item can be in progress ([>])")
        self.steps = steps


def update_plan(ctx: ToolContext, items: list[str]) -> ToolOutput:
    """Replace the whole plan checklist.

    Args:
        items: Plan lines, each starting with [ ], [>], [x] or [-]. At most one [>].
    """
    plan: Plan | None = getattr(ctx.state, "plan", None) if ctx.state else None
    if plan is None:
        if ctx.state is None:
            raise ToolError("no agent state attached to this context")
        plan = Plan()
        ctx.state.plan = plan
    plan.set_from_lines(items)
    return ToolOutput("plan updated:\n" + plan.render(), data={"steps": len(plan.steps)})
