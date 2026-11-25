from __future__ import annotations

import shutil
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from Application.Benchmarks.BenchmarkAdapter import BenchmarkTask


from ..Config.SweepConfig import SweepConfig
from ..Evidence.EvidenceBuilder import EvidenceBuilder, RolloutView
from ..Prompts.PromptCatalog import load
from .ProposalValidator import ProposalValidator
from .StageResult import ModeResult, StageResult


class ProposalEngine:
    def __init__(self, config: SweepConfig, improver, selector):
        self.config = config
        self.improver = improver
        self.selector = selector
        self.validator = ProposalValidator()
        self.evidence = EvidenceBuilder(config.run_root / "evidence")

    def propose_stage(self, dimension: str, task, base: list[RolloutView], harness_dir: Path,
                      label: str, library_dir: Path | None = None,
                      pool: list[tuple[str, Path, RolloutView | None]] | None = None,
                      decisions: dict[str, str] | None = None) -> StageResult:
        context = self.evidence.build_task(
            task.task_id, task.instruction, base, harness_dir, library_dir, pool, decisions)
        mission = load("HarnessPropose.md").format(
            dimension=dimension, task=task.instruction, evidence=context)
        reply = self.improver.call(mission, context, label)
        edited = context / "harness"
        tree = {path.name: path.read_text(encoding="utf-8") for path in edited.glob("*.md")}
        errors = self.validator.validate(tree)
        if errors:
            return StageResult(label, dimension, fallback=True, error="; ".join(errors), tree=tree)
        if not reply.edited:
            return StageResult(label, dimension, fallback=True,
                               error="proposer returned no file edits",
                               notes=self.validator.notes(reply.text or ""), tree=tree)
        return StageResult(label, dimension, self.validator.notes(reply.text or ""), tree=tree)

    def run_parallel(self, task, base: list[RolloutView], base_dir: Path,
                     library_dir: Path | None = None) -> ModeResult:
        result = ModeResult("parallel", task.task_id)
        dimensions = [("INV", "InvariantProcedure.md"), ("DOM", "DomainKnowledge.md")]
        with ThreadPoolExecutor(max_workers=min(2, self.config.k)) as pool:
            futures = [
                pool.submit(self.propose_stage, dimension, task, base, base_dir,
                            f"{dimension.lower()}{index}", library_dir)
                for index in range(1, self.config.k + 1) for dimension, _ in dimensions
            ]
            stages = [future.result() for future in futures]
        result.stages.extend(stages)
        candidates = []
        for stage in stages:
            candidate_dir = self.config.run_root / "harnesses" / stage.label
            candidate_dir.mkdir(parents=True, exist_ok=True)
            for name, content in stage.tree.items():
                (candidate_dir / name).write_text(content, encoding="utf-8")
            candidates.append((stage.label, candidate_dir, None))
        compositions = []
        for index in range(1, self.config.k + 1):
            stage = self.propose_stage(
                "AGG", task, base, base_dir, f"agg{index}", library_dir, candidates,
                {item.label: item.notes for item in stages})
            compositions.append(stage)
            result.stages.append(stage)
        result.finals = [stage.label for stage in compositions]
        return result

    def run_sequential(self, task, base: list[RolloutView], base_dir: Path,
                       library_dir: Path | None = None) -> ModeResult:
        result = ModeResult("sequential", task.task_id)
        current_dir = base_dir
        history = []
        for round_index in range(1, self.config.k + 1):
            stages = [
                self.propose_stage(dimension, task, base, current_dir,
                                   f"{dimension.lower()}{round_index}", library_dir, history)
                for dimension in ("INV", "DOM")
            ]
            result.stages.extend(stages)
            current_candidates = history + [
                (stage.label, self._write_tree(stage), None) for stage in stages
            ]
            composed = self.propose_stage(
                "COMPOSE", task, base, current_dir, f"c{round_index}", library_dir,
                current_candidates, {stage.label: stage.notes for stage in result.stages})
            result.stages.append(composed)
            current_dir = self._write_tree(composed)
            history = current_candidates + [(composed.label, current_dir, None)]
        result.finals = [f"c{index}" for index in range(1, self.config.k + 1)]
        return result

    def _write_tree(self, stage: StageResult) -> Path:
        destination = self.config.run_root / "harnesses" / stage.label
        destination.mkdir(parents=True, exist_ok=True)
        for name, content in stage.tree.items():
            (destination / name).write_text(content, encoding="utf-8")
        return destination
