from __future__ import annotations

import re
from dataclasses import dataclass, field

from Application.Tools.BaseTool import ToolContext, ToolError, ToolOutput

SYMBOL = {
    "pending": "[ ]",
    "in_progress": "[>]",
    "done": "[x]",
    "skipped": "[-]",
    "failed": "[!]",
}
MARKS = {
    "[ ]": "pending",
    "[>]": "in_progress",
    "[x]": "done",
    "[X]": "done",
    "[-]": "skipped",
    "[!]": "failed",
}


@dataclass
class PlanStep:
    title: str
    status: str = "pending"


@dataclass
class Plan:
    steps: list[PlanStep] = field(default_factory=list)
    focus: str = ""
    last_updated_step: int = 0

    def render(self) -> str:
        return "\n".join(f"{SYMBOL.get(s.status, '[ ]')} {s.title}" for s in self.steps) or "(no plan yet)"

    @property
    def current(self) -> PlanStep | None:
        return next((s for s in self.steps if s.status == "in_progress"), None)

    def set_from_lines(self, lines: list[str], focus: str = "") -> None:
        steps: list[PlanStep] = []
        for raw in lines:
            m = re.match(r"^\s*(\[[ >xX\-!]\])\s*(.+)$", str(raw))
            if not m:
                raise ToolError(f"plan item {raw!r} must start with [ ], [>], [x], [-], or [!]")
            steps.append(PlanStep(m.group(2).strip(), MARKS[m.group(1)]))
        if sum(s.status == "in_progress" for s in steps) > 1:
            raise ToolError("at most one plan item can be in progress ([>])")
        self.steps = steps
        if focus.strip():
            self.focus = focus.strip()
        elif self.current is not None:
            self.focus = self.current.title
        elif steps:
            pending = next((s for s in steps if s.status == "pending"), None)
            self.focus = pending.title if pending else steps[-1].title

    def finalize(self, run_status: str) -> bool:
        if not self.steps:
            return False
        changed = False
        target = "done" if run_status in ("done", "completed") else "failed"
        for step in self.steps:
            if step.status == "in_progress":
                step.status = target
                changed = True
            elif target == "done" and step.status == "pending":
                step.status = "done"
                changed = True
        self.focus = "Task completed" if target == "done" else f"Stopped ({run_status})"
        return changed or True

    def to_payload(self, elapsed: str = "") -> dict:
        payload_steps = [
            {"id": f"step_{i + 1}", "title": s.title, "status": s.status}
            for i, s in enumerate(self.steps)
        ]
        active = self.focus or (self.current.title if self.current else "")
        if not active and payload_steps:
            active = payload_steps[0]["title"]
        return {
            "steps": payload_steps,
            "focus": active,
            "elapsed": elapsed,
            "total": len(payload_steps),
            "completed": sum(1 for s in self.steps if s.status == "done"),
        }


def update_plan(ctx: ToolContext, items: list[str], focus: str = "") -> ToolOutput:
    """Replace or dynamically revise the plan checklist as tasks evolve.

    Args:
        items: Plan lines, each starting with [ ], [>], [x], [-], or [!]. At most one [>].
        focus: Optional short description of the current active objective.
    """
    plan: Plan | None = getattr(ctx.state, "plan", None) if ctx.state else None
    if plan is None:
        if ctx.state is None:
            raise ToolError("no agent state attached to this context")
        plan = Plan()
        ctx.state.plan = plan
    plan.set_from_lines(items, focus=focus)
    plan.last_updated_step = int(getattr(ctx.state, "step", 0) or 0)
    return ToolOutput("plan updated:\n" + plan.render(), data={"steps": len(plan.steps)})
