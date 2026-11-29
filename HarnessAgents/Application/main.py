"""Hyperflow HarnessAgents entrypoint wiring CLI args, UI helpers, HarnessBuilder, and Webserver."""
from __future__ import annotations

import sys
from pathlib import Path

_HARNESS_ROOT = Path(__file__).resolve().parent.parent
if str(_HARNESS_ROOT) not in sys.path:
    sys.path.insert(0, str(_HARNESS_ROOT))

from Application.Agents.AgentConfig import AgentConfig
from Application.Cli.Console import Console, Spinner, event_printer
from Application.HarnessBuilder import build_harness
from Application.Paths import state_dir
from Application.Tools.Toolset import coding_tools
from Application.Utils import (
    attach_mcp_tools,
    build_cli_model,
    discover_plugins,
    parse_cli_args,
    print_harness_ready,
    run_adaptation,
    run_autonomous,
    run_repl,
    splash,
    start_auto_square,
)


def _launch_server(args) -> int:
    try:
        from Webserver import server

        return server.run_server(port=args.port, host="0.0.0.0", args=args) or 0
    except Exception as exc:
        Console().warn(f"Failed to launch Harness server: {exc}")
        return 1


def main(argv=None) -> int:
    args = parse_cli_args(argv)
    if args.server:
        return _launch_server(args)

    console = Console()
    splash(console)

    with Spinner("loading model", frames="helix", min_time=0.4) as sp:
        model = build_cli_model(args)
        if hasattr(model, "warmup"):
            model.warmup()
        label = getattr(model, "name", args.provider)
        if getattr(model, "model", None):
            label += f"/{model.model}"
        sp.done(console.paint("bold_green", "✓") + f" model: {label}")

    if args.benchmark:
        return run_adaptation(args, model, console)

    workspace = Path(args.workspace).resolve()
    interactive_repl = not args.task
    if interactive_repl:
        console.dim("  no task given — interactive mode (type 'exit' to quit)")

    config = AgentConfig(
        max_steps=args.max_steps,
        context_budget=args.budget,
        sandbox=args.sandbox,
        sandbox_image=args.image,
        preset=args.preset,
        interactive=args.interactive,
        auto_approve=args.auto_approve,
        memory=args.memory,
        memory_path=args.memory_path,
        background_tasks=args.background,
    )
    log_path = args.log or str(state_dir(workspace) / "events.jsonl")

    with Spinner("registering tools", frames="scan", min_time=0.3) as sp:
        tools = coding_tools(args.preset)
        sp.done(console.paint("bold_green", "✓") + f" {len(tools.names)} built-in tool(s)")

    plugins = discover_plugins(workspace, console=console)
    mcp_total = attach_mcp_tools(
        workspace, tools, mcp_config=args.mcp_config, no_mcp=args.no_mcp, console=console
    )

    with Spinner("starting harness", frames="pulse", min_time=0.4) as sp:
        harness, log = build_harness(
            workspace=workspace,
            model=model,
            config=config,
            tools=tools,
            plugins=plugins,
            log_path=log_path,
            use_cache=False,
        )
        extras = ["agent-memory"] if getattr(harness, "memory_bridge", None) else []
        sp.done()

    print_harness_ready(
        console,
        label=label,
        workspace=str(args.workspace),
        builtin_tools=len(tools.names),
        mcp_tools=mcp_total,
        plugin_count=len(getattr(plugins, "_plugins", [])),
        extras=extras,
    )
    log.subscribe(event_printer(console))

    if not interactive_repl:
        return run_autonomous(
            args.task, args=args, harness=harness, console=console, model=model, log_path=log_path
        )

    on_done = start_auto_square(args, model, console, tools, plugins)
    return run_repl(
        args=args, harness=harness, console=console, model=model, log_path=log_path, on_task_done=on_done
    )


if __name__ == "__main__":
    raise SystemExit(main())
