from __future__ import annotations

from typing import Any


def workflow_nudge(state: Any, step: int, max_steps: int,
                   consecutive_errors: int = 0) -> str | None:
    plan = getattr(state, "plan", None)
    steps = getattr(plan, "steps", None) or []

    if consecutive_errors >= 2:
        return ("The last actions keep failing. Stop retrying the same approach: "
                "re-read the error, try a different tool or strategy, or use "
                "delegate for a fresh perspective.")

    if not steps:
        if step >= 2:
            return ("No plan yet. Call update_plan now with concrete steps "
                    "(research -> act -> verify), then work through them.")
        return None

    pending = [s for s in steps if s.status == "pending"]
    current = getattr(plan, "current", None)
    done = [s for s in steps if s.status == "done"]

    if current is None and pending:
        return ("Your plan has pending steps but nothing in progress. "
                "Mark exactly one step [>] with update_plan and continue.")

    if not pending and current is None and step < max_steps:
        return ("Every plan step is done but the task is not finished. "
                "Verify the result (run_tests/run_linter) or update_plan with "
                "the remaining work before declaring done.")

    return None
