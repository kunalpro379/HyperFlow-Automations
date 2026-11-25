from __future__ import annotations

from pathlib import Path

from Application.Agents.AgentConfig import AgentConfig
from Application.Agents.Harness import Harness
from Application.LLM.Model import ModelProvider
from Application.Storage.EventLog import EventLog

from Application.Benchmarks.BenchmarkAdapter import BenchmarkTask

from .Config.SweepConfig import SweepConfig
from .Evidence.EvidenceBuilder import RolloutView


class RolloutExecutor:
    def __init__(self, config: SweepConfig, model: ModelProvider,
                 improver_model: ModelProvider, tools=None, plugins=None,
                 console=None, verbose: bool = True):
        self.config = config
        self.model = model
        self.improver_model = improver_model
        self.tools = tools
        self.plugins = plugins
        self.console = console
        self.verbose = verbose

    def execute(self, task: BenchmarkTask, harness_dir: Path | None, label: str) -> RolloutView:
        run_id = f"{self.config.namespace}/{task.task_id}/{label}"
        run_dir = self.config.run_root / "executions" / task.task_id.replace("/", "__") / label
        run_dir.mkdir(parents=True, exist_ok=True)
        log_path = run_dir / "events.jsonl"
        log = EventLog(log_path)
        config = AgentConfig(**self.config.agent_config.__dict__)
        kwargs = {}
        if self.tools is not None:
            kwargs["tools"] = self.tools
        harness = Harness(model=self.model, workspace=self.config.workspace,
                          config=config, log=log, **kwargs)
        if self.plugins is not None:
            self.plugins.install(harness)
        self._apply_candidate(harness, harness_dir)
        if self.verbose and self.console is not None:
            self.console.dim(f"  ▸ rollout {label} — {task.task_id}")
            from Application.Cli.Console import event_printer
            log.subscribe(event_printer(self.console))
        result = harness.run(task.instruction)
        trajectory = self._trajectory(log_path, result.text)
        (run_dir / "trajectory.md").write_text(trajectory, encoding="utf-8")
        (run_dir / "result.txt").write_text(result.text, encoding="utf-8")
        deliverable = self.config.benchmark.deliverable(run_dir)
        (run_dir / "deliverable.txt").write_text(deliverable, encoding="utf-8")
        return RolloutView(label, run_id, run_dir, task.instruction, trajectory, deliverable)

    @staticmethod
    def _apply_candidate(harness: Harness, harness_dir: Path | None) -> None:
        """Point the runtime at the candidate harness.

        SystemInstructions.md replaces the base instructions; any additional
        .md files the candidate added (e.g. DomainKnowledge.md) are appended
        as extra context sections so new components actually take effect.
        """
        if harness_dir is None:
            return
        harness_dir = Path(harness_dir)
        instructions_path = harness_dir / "SystemInstructions.md"
        if not instructions_path.is_file():
            return
        text = instructions_path.read_text(encoding="utf-8").strip()
        prompt_root = harness.workspace / "Application" / "Prompts"
        standard = {p.name for p in prompt_root.glob("*.md")} if prompt_root.is_dir() else set()
        for extra in sorted(harness_dir.glob("*.md")):
            if extra.name in standard or extra.name == "SystemInstructions.md":
                continue
            body = extra.read_text(encoding="utf-8", errors="replace").strip()
            if body:
                text += f"\n\n## {extra.stem}\n{body}"
        harness.builder.instructions = text

    def _trajectory(self, path: Path, final_text: str) -> str:
        lines = [f"[FINAL] {final_text}"]
        if path.is_file():
            for raw in path.read_text(encoding="utf-8").splitlines():
                if not raw.strip():
                    continue
                try:
                    import json
                    event = json.loads(raw)
                except ValueError:
                    continue
                data = event.get("data", {})
                if event.get("type") == "ToolCall":
                    lines.append(f"[ACTION] {data.get('name')} {data.get('arguments')}")
                elif event.get("type") == "ToolResult":
                    lines.append(f"[OBSERVATION] {data.get('content', '')}")
                elif event.get("type") == "Error":
                    lines.append(f"[ERROR] {data.get('message', '')}")
        return "\n".join(lines)
