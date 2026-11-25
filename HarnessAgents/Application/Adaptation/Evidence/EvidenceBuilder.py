from __future__ import annotations

import shutil
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class RolloutView:
    label: str
    run_id: str
    run_dir: Path
    instruction: str
    trajectory: str
    deliverable: str


class EvidenceBuilder:
    def __init__(self, root: Path):
        self.root = root

    def build_task(self, task_id: str, instruction: str, rollouts: list[RolloutView],
                   harness_dir: Path, library_dir: Path | None = None,
                   pool: list[tuple[str, Path, RolloutView | None]] | None = None,
                   decisions: dict[str, str] | None = None) -> Path:
        root = self.root / task_id.replace("/", "__")
        if root.exists():
            shutil.rmtree(root)
        (root / "rollouts").mkdir(parents=True)
        (root / "deliverables").mkdir()
        (root / "harness").mkdir()
        (root / "task.md").write_text(instruction, encoding="utf-8")
        for source in sorted(Path(harness_dir).glob("*.md")):
            shutil.copy2(source, root / "harness" / source.name)
        for rollout in rollouts:
            (root / "rollouts" / f"{rollout.label}.md").write_text(rollout.trajectory, encoding="utf-8")
            (root / "deliverables" / f"{rollout.label}.md").write_text(rollout.deliverable, encoding="utf-8")
        if library_dir and Path(library_dir).is_dir():
            shutil.copytree(library_dir, root / "library", dirs_exist_ok=True)
        if pool:
            (root / "pool").mkdir(exist_ok=True)
            for label, candidate_dir, rollout in pool:
                target = root / "pool" / label
                target.mkdir(parents=True)
                if Path(candidate_dir).is_dir():
                    shutil.copytree(candidate_dir, target / "harness", dirs_exist_ok=True)
                if rollout:
                    (target / "rollout.md").write_text(rollout.trajectory, encoding="utf-8")
                    (target / "deliverable.md").write_text(rollout.deliverable, encoding="utf-8")
        for label, notes in (decisions or {}).items():
            (root / "decisions").mkdir(exist_ok=True)
            (root / "decisions" / f"{label}.md").write_text(notes or "No decision notes.", encoding="utf-8")
        return root
