from __future__ import annotations

from pathlib import Path

from ..Proposals.ProposalEngine import ProposalEngine


class SelectionEngine:
    def __init__(self, proposals: ProposalEngine):
        self.proposals = proposals

    def choose(self, task, rollouts: dict[str, object], finals: list[str]) -> str:
        candidates = []
        for label in finals:
            view = rollouts.get(label)
            if view is not None and view.deliverable.strip():
                candidates.append(label)
        if not candidates:
            raise ValueError("no final produced a deliverable")
        if len(candidates) == 1:
            return candidates[0]
        mission = (
            "Choose the single best final deliverable for this task. Return only the label.\n\n"
            f"Task:\n{task.instruction}\n\nCandidates:\n" +
            "\n\n".join(f"{label}:\n{rollouts[label].deliverable}" for label in candidates)
        )
        reply = self.proposals.selector.call(mission, Path(self.proposals.config.run_root), "select")
        for label in candidates:
            if label in reply.text:
                return label
        return candidates[0]
