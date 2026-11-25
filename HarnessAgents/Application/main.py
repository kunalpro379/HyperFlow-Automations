from __future__ import annotations

import argparse
import os
import sys
import threading
from pathlib import Path

# Ensure HarnessAgents root is in sys.path
_HARNESS_ROOT = Path(__file__).resolve().parent.parent
if str(_HARNESS_ROOT) not in sys.path:
    sys.path.insert(0, str(_HARNESS_ROOT))

from Application.Agents.AgentConfig import AgentConfig
from Application.Agents.Harness import Harness
from Application.Cli.Console import (C_GOLD, C_GREEN, C_RED, Console, Spinner,
                                     event_printer)
from Application.LLM import ModelRegistry
from Application.Storage.EventLog import EventLog

BANNER = r"""
██╗  ██╗██╗   ██╗██████╗ ███████╗██████╗ ███████╗██╗      ██████╗ ██╗    ██╗
██║  ██║╚██╗ ██╔╝██╔══██╗██╔════╝██╔══██╗██╔════╝██║     ██╔═══██╗██║    ██║
███████║ ╚████╔╝ ██████╔╝█████╗  ██████╔╝█████╗  ██║     ██║   ██║██║ █╗ ██║
██╔══██║  ╚██╔╝  ██╔═══╝ ██╔══╝  ██╔══██╗██╔══╝  ██║     ██║   ██║██║███╗██║
██║  ██║   ██║   ██║     ███████╗██║  ██║██║     ███████╗╚██████╔╝╚███╔███╔╝
╚═╝  ╚═╝   ╚═╝   ╚═╝     ╚══════╝╚═╝  ╚═╝╚═╝     ╚══════╝ ╚═════╝  ╚══╝╚══╝
"""


def build_model(args) -> object:
    if args.provider == "scripted":
        from Application.LLM.HuggingFaceModel import ScriptedModel
        replies = [l.strip() for l in sys.stdin if l.strip()] if not args.task else []
        return ScriptedModel(replies)
    extra = {"api_key": args.api_key} if getattr(args, "api_key", None) else {}
    return ModelRegistry.create(args.provider, model=args.model or None, **extra)


def mcp_config_paths(args, workspace: Path) -> list[Path]:
    from Application.Paths import agents_dir
    paths = []
    if args.mcp_config:
        paths.append(Path(args.mcp_config))
    for candidate in (agents_dir(workspace) / "mcp.json",
                      workspace / ".harness" / "mcp.json"):
        if candidate.exists() and candidate not in paths:
            paths.append(candidate)
    return paths


def attach_mcp_tools(args, tools, console: Console) -> None:
    if args.no_mcp:
        return
    from Application.MCP import (connect_servers_parallel, load_server_configs,
                                 register_into_tools)
    configs: dict = {}
    for path in mcp_config_paths(args, Path(args.workspace).resolve()):
        if not path.exists():
            console.warn(f"MCP config not found: {path}")
            continue
        try:
            loaded = load_server_configs(path)
            configs.update(loaded)
            console.dim(f"  {path.name}: {len(loaded)} server(s)")
        except Exception as e:
            console.warn(f"  {path.name}: {e}")
    if not configs:
        return
    console.dim("  connecting MCP servers (first run can be slow while uvx resolves)...")

    def on_connect(name: str, n_tools: int) -> None:
        console.line("  " + console.paint("bold_green", "✓") + f" {name}: {n_tools} tool(s)")

    registry, errors = connect_servers_parallel(configs, on_connect=on_connect)
    for err in errors:
        console.warn(f"  MCP server failed: {err}")
    counts = register_into_tools(registry, tools)
    total = sum(counts.values())
    console.line("  " + console.paint("bold_green", "✓") + f" MCP: {total} tool(s) registered")


def discover_plugins(args, console: Console):
    from Application.Plugins.Plugin import PluginRegistry
    registry = PluginRegistry()
    from Application.Paths import plugins_dir
    plugin_dir = plugins_dir(Path(args.workspace).resolve())
    if plugin_dir.is_dir():
        with Spinner("loading plugins", min_time=0.3) as sp:
            n = registry.discover(plugin_dir)
            sp.done(console.paint("bold_green", "✓") + f" {n} plugin(s)")
    return registry


def square_engine(args, solver_model, console: Console, benchmark, tools, plugins):
    from Application.Adaptation.AdaptationEngine import AdaptationEngine
    from Application.Adaptation.Config.SweepConfig import SweepConfig
    from Application.Agents.AgentConfig import AgentConfig

    agent_config = AgentConfig(max_steps=args.max_steps,
                               context_budget=args.budget, preset=args.preset,
                               interactive=False, memory=False)
    config = SweepConfig(
        benchmark, Path(args.workspace).resolve(), Path(args.square_output),
        k=args.square_k, mode=args.square_mode, seed=args.square_seed,
        agent_config=agent_config)
    return AdaptationEngine(config, solver_model, solver_model,
                            tools=tools, plugins=plugins, console=console)


def print_square_rows(console: Console, rows) -> int:
    for row in rows:
        score = "ungraded" if row.score is None else f"{row.score:.2%}"
        console.line(f"{row.domain}/{row.task_id}: {row.status}, "
                     f"chosen={row.chosen_label}, score={score}")
    return 0 if all(row.status == "ok" for row in rows) else 1


def build_square_benchmark(args, name: str, workspace: Path, model):
    from Application.Benchmarks.BenchmarkFactory import BenchmarkFactory
    from Application.Benchmarks.SessionBenchmarkAdapter import SessionBenchmarkAdapter

    if name == "session":
        from Application.Paths import state_dir
        return SessionBenchmarkAdapter(
            state_dir(workspace) / "memory" / "runs.jsonl",
            workspace, model, judge_model=model)
    return BenchmarkFactory.create(
        name, Path(args.dataset_root), workspace, model, judge_model=model)


def run_adaptation(args, solver_model, console: Console,
                   tools=None, plugins=None) -> int:
    from Application.Tools.Toolset import coding_tools

    workspace = Path(args.workspace).resolve()
    benchmark = build_square_benchmark(args, args.benchmark, workspace, solver_model)
    if tools is None:
        with Spinner("registering tools", min_time=0.3) as sp:
            tools = coding_tools(args.preset)
            sp.done(console.paint("bold_green", "✓") + f" {len(tools.names)} built-in tool(s)")
        attach_mcp_tools(args, tools, console)
    if plugins is None:
        plugins = discover_plugins(args, console)
    engine = square_engine(args, solver_model, console, benchmark, tools, plugins)
    return print_square_rows(console, engine.run(args.square_tasks))


def main() -> int:
    parser = argparse.ArgumentParser(prog="hyperflow",
                                     description="HYPERFLOW — the Harness coding agent")
    parser.add_argument("task", nargs="?", default="", help="Task for the agent")
    parser.add_argument("--workspace", "-w", default=".", help="Workspace directory")
    parser.add_argument("--provider", "-p",
                        default=os.environ.get("HARNESS_PROVIDER", "nemotron"),
                        choices=ModelRegistry.kinds(), help="Model provider")
    parser.add_argument("--model", "-m", default=None, help="Model name")
    parser.add_argument("--api-key", default=None,
                        help="API key (default: provider env var, e.g. NVIDIA_API_KEY)")
    parser.add_argument("--sandbox", default="local", choices=["local", "docker"])
    parser.add_argument("--preset", default="full",
                        choices=["full", "minimal", "small-model"])
    parser.add_argument("--max-steps", type=int, default=40)
    parser.add_argument("--budget", type=int, default=24576, help="Context token budget")
    parser.add_argument("--log", default=None, help="JSONL event log path")
    parser.add_argument("--interactive", dest="interactive", action="store_true",
                        default=True,
                        help="Prompt before EXTERNAL/DANGEROUS actions (default: on)")
    parser.add_argument("--no-interactive", dest="interactive", action="store_false",
                        help="Never prompt — deny all EXTERNAL/DANGEROUS actions")
    parser.add_argument("--memory", dest="memory", action="store_true", default=True,
                        help="Enable long-term agent memory (default: on)")
    parser.add_argument("--no-memory", dest="memory", action="store_false",
                        help="Disable long-term agent memory")
    parser.add_argument("--autonomous", action="store_true",
                        help="Never stop: keep continuing the task until the agent replies DONE")
    parser.add_argument("--memory-path", default="",
                        help="Agent memory store path (default: <workspace>/.agents/.harness/memory/agentmem.json)")
    parser.add_argument("--mcp-config", default=None,
                        help="Path to an mcpServers JSON config (default: <workspace>/.agents/mcp.json)")
    parser.add_argument("--no-mcp", action="store_true", help="Disable MCP servers")
    parser.add_argument("--auto-approve", default="workspace_write",
                        choices=["read", "workspace_write", "external"])
    parser.add_argument("--image", default="python:3.12-slim", help="Docker image")
    parser.add_argument("--benchmark", choices=["jobbench", "workbuddy", "harveylab"],
                        default=None, help="Adaptation benchmark")
    parser.add_argument("--dataset-root", default=".agents/.harness/adaptation/datasets",
                        help="Adaptation manifest and source directory")
    parser.add_argument("--square-output", default=".agents/.harness/adaptation",
                        help="Adaptation run, library, and memory root")
    parser.add_argument("--square-k", type=int, default=1)
    parser.add_argument("--square-mode", choices=["parallel", "sequential"], default="parallel")
    parser.add_argument("--square-seed", type=int, default=None)
    parser.add_argument("--square-tasks", type=int, default=None,
                        help="Limit adaptation to the first N tasks")
    parser.add_argument("--adapt-every", type=int, default=3,
                        help="Auto-run a Harness Square sweep every N completed "
                             "interactive tasks (0 disables)")
    parser.add_argument("--server", action="store_true",
                        help="Run standalone FastAPI/SSE Agent Server on port 5050 for AgentDashboard")
    parser.add_argument("--port", type=int, default=5050,
                        help="Port for the Agent server (default: 5050)")
    args = parser.parse_args()

    if args.server:
        harness_root = Path(__file__).resolve().parent.parent
        if str(harness_root) not in sys.path:
            sys.path.insert(0, str(harness_root))
        try:
            import server
            return server.run_server(port=args.port, host="0.0.0.0", args=args)
        except Exception as e:
            console = Console()
            console.warn(f"Failed to launch Harness server: {e}")
            return 1

    console = Console()
    console.banner(BANNER)
    with Spinner("loading model", min_time=0.4) as sp:
        model = build_model(args)
        if hasattr(model, "warmup"):
            model.warmup()
        label = getattr(model, "name", args.provider)
        if getattr(model, "model", None):
            label += f"/{model.model}"
        sp.done(console.paint("bold_green", "✓") + f" model: {label}")

    if args.benchmark:
        return run_adaptation(args, model, console)

    task = args.task
    interactive = not task
    if interactive:
        console.dim("  no task given — interactive mode (type 'exit' to quit)")

    config = AgentConfig(max_steps=args.max_steps, context_budget=args.budget,
                         sandbox=args.sandbox, sandbox_image=args.image,
                         preset=args.preset, interactive=args.interactive,
                         auto_approve=args.auto_approve,
                         memory=args.memory, memory_path=args.memory_path)
    from Application.Paths import state_dir
    log_path = args.log or str(state_dir(args.workspace) / "events.jsonl")

    from Application.Tools.Toolset import coding_tools
    with Spinner("registering tools", min_time=0.3) as sp:
        tools = coding_tools(args.preset)
        sp.done(console.paint("bold_green", "✓") + f" {len(tools.names)} built-in tool(s)")

    plugins = discover_plugins(args, console)
    attach_mcp_tools(args, tools, console)

    with Spinner("starting harness", min_time=0.4) as sp:
        log = EventLog(log_path)
        harness = Harness(model=model, workspace=args.workspace, config=config,
                          tools=tools, log=log)
        plugins.install(harness)
        extras = ["agent-memory"] if getattr(harness, "memory_bridge", None) else []
        sp.done(console.paint("bold_green", "✓")
                + f" harness ready ({', '.join(extras) or 'no memory'})")

    log.subscribe(event_printer(console))

    def autonomy_prompt(original: str) -> str:
        return (f"Original task: {original}\n\n"
                "Continue autonomously toward that goal. Keep working with tools until the "
                "goal is genuinely achieved and verified — do not redo steps you already "
                "completed, and do not start unrelated work. If the goal is already fully "
                "achieved, reply with exactly: DONE")

    def finished(result) -> bool:
        return (result.text or "").strip().upper().startswith("DONE")

    def confirm_continue() -> bool:
        try:
            ans = input(console.paint("bold_yellow", "agent paused — continue? [y/N] ")
                        ).strip().lower()
        except (EOFError, KeyboardInterrupt):
            return False
        return ans in ("y", "yes")

    def run_one(task_text: str):
        console.heading(f"task: {task_text}")
        with Spinner("running agent") as sp:
            result = harness.run(task_text)
            sp.done()
        accent = C_GREEN if result.status == "done" else C_RED
        console.panel("result", [
            ("status", result.status),
            ("steps", str(result.steps)),
            ("model", getattr(model, "name", args.provider)),
            ("events", log_path),
        ], accent=accent)
        if result.text:
            console.line()
            console.stream(result.text)
        console.line()
        console.line(harness.tracer.render_summary())
        return result

    def run_autonomous(first_task: str):
        result = run_one(first_task)
        while args.autonomous and not finished(result):
            if args.interactive and not confirm_continue():
                console.dim("  autonomous loop stopped by user")
                break
            try:
                result = run_one(autonomy_prompt(first_task))
            except KeyboardInterrupt:
                console.warn("  interrupted — returning to prompt")
                break
        return 0 if result.status == "done" else 1

    if not interactive:
        return run_autonomous(task)

    square_lock = threading.Lock()
    square_count = {"n": 0}

    def auto_square() -> None:
        """Harness Square is always on: every --adapt-every tasks, quietly
        re-adapt the harness from the most recent session runs in the
        background so the prompt stays responsive."""
        if args.adapt_every <= 0:
            return
        square_count["n"] += 1
        if square_count["n"] % args.adapt_every:
            return
        if not square_lock.acquire(blocking=False):
            console.dim("  harness-square: previous sweep still running — skipped")
            return

        def worker() -> None:
            try:
                console.dim("  ◈ harness-square: adapting from recent runs…")
                workspace = Path(args.workspace).resolve()
                benchmark = build_square_benchmark(args, "session", workspace, model)
                engine = square_engine(args, model, console, benchmark, tools, plugins)
                engine.executor.console = None
                engine.executor.verbose = False
                rows = engine.run(2)
                summary = ", ".join(f"{r.task_id}→{r.chosen_label}" for r in rows)
                console.line("  " + console.paint(C_GOLD, "◈")
                             + f" harness-square done: {summary or 'no tasks'}")
            except Exception as e:
                console.warn(f"  harness-square sweep failed: {e}")
            finally:
                square_lock.release()

        threading.Thread(target=worker, daemon=True).start()

    exit_code = 0
    while True:
        try:
            task = input(console.paint("bold_magenta", "❯ ")).strip()
        except (EOFError, KeyboardInterrupt):
            console.line()
            break
        if not task:
            continue
        if task.lower() in ("exit", "quit", "/exit", "/quit"):
            break
        if task.lower() in ("/perms", "/permissions"):
            from Application.HITL.Policy import PermissionStore
            from Application.Paths import state_dir
            store = PermissionStore(state_dir(Path(args.workspace).resolve())
                                    / "permissions.json")
            console.section("permissions")
            if not store.tools and not store.groups:
                console.dim("  no saved grants")
            for t in store.tools:
                console.line(f"  {console.paint(C_GOLD, 'tool ')}{t}")
            for g in store.groups:
                console.line(f"  {console.paint(C_GOLD, 'group')} {g}*")
            try:
                ans = input(console.paint("bold_yellow", "  clear all grants? [y/N] ")).strip().lower()
            except (EOFError, KeyboardInterrupt):
                ans = ""
            if ans in ("y", "yes"):
                store.clear()
                console.ok("permissions cleared")
            continue
        try:
            code = run_autonomous(task)
            exit_code = code if code else exit_code
            auto_square()
        except KeyboardInterrupt:
            console.warn("  interrupted — agent state kept, type 'exit' to quit")
    console.farewell()
    return exit_code


if __name__ == "__main__":
    raise SystemExit(main())
