"""Terminal banners, divider-based summaries, and compact metrics output."""
from __future__ import annotations

from Application.Cli.Console import C_GRAY, C_INDIA_GREEN, C_INDIA_WHITE, C_SAFFRON, C_SLATE, Console

BANNER = r"""
██╗  ██╗██╗   ██╗██████╗ ███████╗██████╗ ███████╗██╗      ██████╗ ██╗    ██╗
██║  ██║╚██╗ ██╔╝██╔══██╗██╔════╝██╔══██╗██╔════╝██║     ██╔═══██╗██║    ██╗
███████║ ╚████╔╝ ██████╔╝█████╗  ██████╔╝█████╗  ██║     ██║   ██║██║ █╗ ██║
██╔══██║  ╚██╔╝  ██╔═══╝ ██╔══╝  ██╔══██╗██╔══╝  ██║     ██║   ██║██║███╗██║
██║  ██║   ██║   ██║     ███████╗██║  ██║██║     ███████╗╚██████╔╝╚███╔███╔╝
╚═╝  ╚═╝   ╚═╝   ╚═╝     ╚══════╝╚═╝  ╚═╝╚═╝     ╚══════╝ ╚═════╝  ╚══╝╚══╝
"""


def splash(console: Console) -> None:
    """Render the startup Triad animation (orange -> green) and ASCII banner."""
    if console.color:
        banner_w = max(len(line) for line in BANNER.strip("\n").splitlines())
        console.show_image(
            None,
            cols=34,
            animate=True,
            threshold=128,
            glow=(C_SAFFRON, C_INDIA_GREEN),
            pad_left=max(0, (banner_w - 34) // 2),
        )
        console.line()
    console.banner(BANNER)


def print_harness_ready(
    console: Console,
    *,
    label: str,
    workspace: str,
    builtin_tools: int,
    mcp_tools: int,
    plugin_count: int,
    extras: list[str],
) -> None:
    """Render a compact Claude Code-style session readiness strip."""
    console.divider()
    dot = console.paint(C_INDIA_GREEN, "●") if console.color else "*"
    meta = " · ".join([
        label,
        f"ws:{workspace}",
        f"{builtin_tools} tools",
        f"{mcp_tools} mcp",
        f"{plugin_count} plugins",
        f"mem:{','.join(extras) or 'off'}",
    ])
    console.line(f"{dot} {console.paint(C_INDIA_WHITE, 'ready') if console.color else 'ready'}  "
                 + (console.paint(C_SLATE, meta) if console.color else meta))
    console.divider()


def print_run_result(
    console: Console,
    *,
    result,
    harness,
    model,
    provider: str,
    log_path: str,
) -> None:
    """Render Markdown response without boxes and append a divider-separated metrics line."""
    accent = C_INDIA_GREEN if result.status == "done" else C_SAFFRON
    if result.text:
        console.markdown_block("agent", result.text, accent=accent)

    summary = harness.tracer.summary()
    total_s = summary["model_latency_s"] + summary["tool_latency_s"]
    mark = console.paint(accent, "✓" if result.status == "done" else "!") if console.color else "*"
    parts = [
        f"{result.status}",
        f"{result.steps} step(s)",
        f"{total_s:.2f}s",
        f"{summary['prompt_tokens']:,} in / {summary['completion_tokens']:,} out",
    ]
    if summary["tool_calls"]:
        parts.append(f"{summary['tool_calls']} tool(s)")
    if summary["failures"]:
        parts.append(f"{summary['failures']} fail")

    console.divider()
    console.line(f"{mark} " + (console.paint(C_SLATE, " · ".join(parts)) if console.color else " · ".join(parts)))
    if summary["by_tool"]:
        tool_items = ", ".join(
            f"{name}×{row['calls']} ({row['latency']:.2f}s)"
            for name, row in sorted(summary["by_tool"].items(), key=lambda kv: -kv[1]["latency"])
        )
        console.line("  " + (console.paint(C_GRAY, f"tools: {tool_items}") if console.color else f"tools: {tool_items}"))
    console.divider()
