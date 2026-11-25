"""HarnessBuilder: constructs and configures a Harness instance from Application components."""
from __future__ import annotations

import os
from pathlib import Path
from typing import Any, Callable, Optional, Tuple


def resolve_model(model_name: Optional[str], default_model: str = "nvidia/nemotron-3-ultra-550b-a55b"):
    from Application.LLM import ModelRegistry

    friendly_map = {
        "SWE-2 Flash Medium": "nvidia/nemotron-3-ultra-550b-a55b",
        "NVIDIA Nemotron Ultra": "nvidia/nemotron-3-ultra-550b-a55b",
        "NVIDIA Nemotron Nano Reasoning": "nvidia/nemotron-3-nano-30b-a3b",
        "SWE-2 Nemotron Flash": "nvidia/nemotron-3-nano-30b-a3b",
    }
    target = friendly_map.get(model_name or "", model_name or default_model)
    provider = os.environ.get("HARNESS_PROVIDER", "nemotron")
    api_key = os.environ.get("NVIDIA_API_KEY", "")
    extra = {"api_key": api_key} if api_key else {}
    return ModelRegistry.create(provider, model=target, **extra)


def build_harness(
    *,
    workspace: Path,
    model_name: Optional[str] = None,
    event_emitter: Optional[Callable[[str, dict], None]] = None,
    hitl_approver: Optional[Callable[[str, dict, Any], bool]] = None,
) -> Tuple[Any, Any]:
    from Application.Agents.AgentConfig import AgentConfig
    from Application.Agents.Harness import Harness
    from Application.HITL.Permission import Risk
    from Application.HITL.Policy import PermissionPolicy
    from Application.MCP import connect_servers_parallel, load_server_configs, register_into_tools
    from Application.Paths import agents_dir, plugins_dir, state_dir
    from Application.Plugins.Plugin import PluginRegistry
    from Application.Storage.EventLog import EventLog
    from Application.Tools.Toolset import coding_tools

    model = resolve_model(model_name)
    s_dir = state_dir(workspace)
    config = AgentConfig(
        memory=True,
        preset="full",
        max_steps=40,
        context_budget=64000,
        allow_delegate=True,
    )
    if event_emitter is not None:
        config.event_emitter = event_emitter

        def _on_stream(kind: str, chunk: str):
            ev_type = "thought_block" if kind == "reasoning" else "message_chunk"
            event_emitter(ev_type, {"chunk": chunk, "thoughtText": chunk})

        model.on_stream = _on_stream

    policy = PermissionPolicy(
        auto_approve=Risk.WORKSPACE_WRITE,
        approver=hitl_approver,
        deny_above=Risk.DANGEROUS,
    )

    tools = coding_tools(config.preset)

    # Connect MCP servers from .agents/mcp.json (agent-browser, aspose-cells, etc.)
    mcp_configs = {}
    for candidate in (
        agents_dir(workspace) / "mcp.json",
        workspace / "HarnessAgents" / ".agents" / "mcp.json",
        workspace / ".harness" / "mcp.json",
    ):
        if candidate.exists():
            try:
                mcp_configs.update(load_server_configs(candidate))
            except Exception:
                pass
    if mcp_configs:
        try:
            mcp_registry, _ = connect_servers_parallel(mcp_configs)
            register_into_tools(mcp_registry, tools)
        except Exception:
            pass

    plugins = PluginRegistry()
    p_dir = plugins_dir(workspace)
    if p_dir.is_dir():
        try:
            plugins.discover(p_dir)
        except Exception:
            pass

    log = EventLog(s_dir / "events.jsonl")
    harness = Harness(model, workspace, config=config, tools=tools, policy=policy, log=log)
    try:
        plugins.install(harness)
    except Exception:
        pass

    if hitl_approver is not None:
        try:
            from Application.HITL.AskHuman import register_ask_human_tool

            def _ask_cb(req: dict) -> str:
                if callable(hitl_approver):
                    return str(hitl_approver("__ask_human__", req, Risk.READ_ONLY))
                return ""

            register_ask_human_tool(harness.tools, _ask_cb)
        except Exception:
            pass

    return harness, log
