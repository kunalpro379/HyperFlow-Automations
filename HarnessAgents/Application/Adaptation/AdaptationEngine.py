from __future__ import annotations

from pathlib import Path

from Application.Benchmarks.BenchmarkAdapter import BenchmarkAdapter
from Application.ContextMgmt.HarnessComponents import HarnessComponent
from Application.Memory.AdaptationMemory import AdaptationMemoryBridge

from .Config.SweepConfig import SweepConfig
from .Evidence.EvidenceBuilder import RolloutView
from .RolloutExecutor import RolloutExecutor
from .Library.ExperienceLibrary import ExperienceLibrary
from .Proposals.ModelProposer import ModelProposer
from .Proposals.ProposalEngine import ProposalEngine
from .Reporting.ReportRenderer import ReportRenderer, SummaryRow
from .Selection.SelectionEngine import SelectionEngine


class AdaptationEngine:
    def __init__(self, config: SweepConfig, solver_model, improver_model, selector_model=None,
                 memory_bridge: AdaptationMemoryBridge | None = None,
                 tools=None, plugins=None, console=None):
        self.config = config
        self.solver_model = solver_model
        self.improver_model = improver_model
        self.selector_model = selector_model or improver_model
        self.memory_bridge = memory_bridge or AdaptationMemoryBridge(config)
        self.executor = RolloutExecutor(config, solver_model, improver_model,
                                        tools=tools, plugins=plugins, console=console)
        self.proposals = ProposalEngine(
            config, ModelProposer(improver_model), ModelProposer(self.selector_model))
        self.selection = SelectionEngine(self.proposals)
        self.library = ExperienceLibrary(config)
        self.components = HarnessComponent(config.workspace)
        self.reporter = ReportRenderer()
        config.save()

    def run(self, max_tasks: int | None = None) -> list[SummaryRow]:
        tasks = self.config.benchmark.tasks()
        if max_tasks is not None:
            tasks = tasks[:max_tasks]
        from Application.Paths import state_dir
        base_source = state_dir(self.config.workspace) / "prompts"
        if not base_source.is_dir():
            base_source = self.config.workspace / "Application" / "Prompts"
        base_harness = self.config.run_root / "base-harness"
        self.components.materialise(base_harness)
        rows = []
        for index, task in enumerate(tasks, 1):
            print(f"[{index}/{len(tasks)}] {task.domain}: {task.task_id}")
            base = [self.executor.execute(task, None, f"base{item}") for item in range(1, self.config.k + 1)]
            library_context = self.library.context(task.domain)
            if self.config.mode == "parallel":
                mode_result = self.proposals.run_parallel(task, base, base_harness, library_context)
            else:
                mode_result = self.proposals.run_sequential(task, base, base_harness, library_context)
            finals = {}
            for label in mode_result.finals:
                candidate_dir = self.config.run_root / "harnesses" / label
                rollout = self.executor.execute(task, candidate_dir, label)
                finals[label] = rollout
            chosen = self.selection.choose(task, {**{item.label: item for item in base}, **finals}, mode_result.finals)
            chosen_rollout = finals[chosen]
            chosen_dir = self.config.run_root / "harnesses" / chosen
            notes = next((stage.notes for stage in mode_result.stages if stage.label == chosen), "")
            self.library.add(task.domain, task.task_id, chosen_dir, notes, chosen_rollout.deliverable)
            self.memory_bridge.record(task.domain, task.task_id, notes, chosen_rollout.deliverable)
            score = self.config.benchmark.score(chosen_rollout.run_dir, task)
            rows.append(SummaryRow(task.task_id, task.domain, "ok", chosen,
                                   score.get("score") if score else None, notes))
        return rows
