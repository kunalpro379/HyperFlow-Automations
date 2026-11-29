"""Pure canonical Harness builder shared by CLI (Application/main.py) and Webserver."""
from __future__ import annotations

import threading
from pathlib import Path
from typing import Any, Callable, Optional, Tuple

_SUBAGENT_STREAM_TLS = threading.local()

from Application.Utils.ModelFactory import resolve_model
from Application.Utils.ResourceLoader import discover_plugins, get_mcp_registry
from Application.Utils.RuntimeConfig import (
    a2a_endpoints_from_env,
    harness_root,
    load_agent_roster,
    load_runtime_config,
)


def _parse_risk(name: str, fallback):
    from Application.HITL.Permission import Risk

    lookup = {
        "read": Risk.READ,
        "workspace_write": Risk.WORKSPACE_WRITE,
        "external": Risk.EXTERNAL,
        "dangerous": Risk.DANGEROUS,
    }
    return lookup.get(str(name).strip().lower(), fallback)


def _build_hitl_policy(
    ws_path: Path,
    hitl_approver: Optional[Callable[[str, dict, Any], bool]],
    auto_approve: str = "workspace_write",
    deny_above: str = "dangerous",
):
    if hitl_approver is None:
        return None
    from Application.HITL.Permission import Risk
    from Application.HITL.Policy import PermissionPolicy, PermissionStore
    from Application.Paths import state_dir

    store = PermissionStore(state_dir(ws_path) / "permissions.json")

    def _wrapped(name: str, arguments: dict, risk: Any) -> Any:
        if name != "__ask_human__" and store.allows(name):
            return True
        return hitl_approver(name, arguments, risk)

    return PermissionPolicy(
        auto_approve=_parse_risk(auto_approve, Risk.WORKSPACE_WRITE),
        approver=_wrapped,
        deny_above=_parse_risk(deny_above, Risk.DANGEROUS),
    )


def build_harness(
    *,
    workspace: Path,
    model: Optional[Any] = None,
    model_name: Optional[str] = None,
    config: Optional[Any] = None,
    tools: Optional[Any] = None,
    plugins: Optional[Any] = None,
    log: Optional[Any] = None,
    log_path: Optional[str] = None,
    event_emitter: Optional[Callable[[str, dict], None]] = None,
    hitl_approver: Optional[Callable[[str, dict, Any], bool]] = None,
    background_engine: Optional[Any] = None,
    sandbox_kind: Optional[str] = None,
    agent_roster: Optional[dict] = None,
    a2a_endpoints: Optional[list[str]] = None,
    use_cache: bool = True,
) -> Tuple[Any, Any]:
    """Assemble and return (Harness, EventLog) purely from dynamic runtime/tree configs."""
    from Application.Agents.AgentConfig import AgentConfig
    from Application.Agents.Harness import Harness
    from Application.ContextMgmt.HarnessTree import HarnessTree
    from Application.HITL.Permission import Risk
    from Application.MCP import register_into_tools
    from Application.Paths import state_dir
    from Application.Storage.EventLog import EventLog
    from Application.Tools.Toolset import coding_tools

    ws_path = Path(workspace).resolve()
    rt = load_runtime_config(ws_path)
    agent_cfg = rt.get("agent") or {}
    resolved_model = model if model is not None else resolve_model(model_name, workspace=ws_path)

    tree = HarnessTree(harness_root())
    tree.ensure_layout()
    effective_roster = agent_roster if agent_roster is not None else load_agent_roster(ws_path)
    resolved_endpoints = a2a_endpoints if a2a_endpoints is not None else a2a_endpoints_from_env()

    if config is None:
        config = AgentConfig(
            memory=bool(agent_cfg.get("memory", True)),
            preset=str(agent_cfg.get("preset", "full")),
            max_steps=agent_cfg.get("max_steps"),
            context_budget=int(agent_cfg.get("context_budget", 64000)),
            sandbox=sandbox_kind or str(agent_cfg.get("sandbox", "local")),
            sandbox_image=str(agent_cfg.get("sandbox_image", "python:3.12-slim")),
            allow_delegate=bool(agent_cfg.get("allow_delegate", True)),
            multi_agent=bool(agent_cfg.get("multi_agent", True)),
            background_max_concurrency=int(agent_cfg.get("background_max_concurrency", 4)),
            auto_approve=str(agent_cfg.get("auto_approve", "workspace_write")),
            deny_above=str(agent_cfg.get("deny_above", "dangerous")),
            agent_roster=effective_roster,
            a2a_endpoints=resolved_endpoints or None,
        )
    else:
        if not getattr(config, "agent_roster", None):
            config.agent_roster = effective_roster
        if resolved_endpoints and not getattr(config, "a2a_endpoints", None):
            config.a2a_endpoints = resolved_endpoints

    if event_emitter is not None:
        config.event_emitter = event_emitter
        def _on_model_stream(kind: str, chunk: str) -> None:
            payload = {"chunk": chunk, "thoughtText": chunk}
            if getattr(_SUBAGENT_STREAM_TLS, "active", False):
                payload["is_subagent"] = True
            event_emitter(
                "thought_block" if kind == "reasoning" else "message_chunk",
                payload,
            )
        resolved_model.on_stream = _on_model_stream

    active_tools = tools if tools is not None else coding_tools(config.preset)
    if tools is None and use_cache:
        mcp_registry = get_mcp_registry(ws_path)
        if mcp_registry is not None:
            try:
                register_into_tools(mcp_registry, active_tools)
            except Exception:
                pass

    active_plugins = plugins if plugins is not None else discover_plugins(ws_path, use_cache=use_cache)
    active_log = log if log is not None else EventLog(log_path or str(state_dir(ws_path) / "events.jsonl"))

    policy = _build_hitl_policy(
        ws_path,
        hitl_approver,
        auto_approve=getattr(config, "auto_approve", "workspace_write"),
        deny_above=getattr(config, "deny_above", "dangerous"),
    )
    harness = Harness(
        resolved_model,
        ws_path,
        config=config,
        tools=active_tools,
        policy=policy,
        log=active_log,
        background_engine=background_engine,
    )
    loaded_instructions = tree.load_instructions()
    if loaded_instructions:
        harness.builder.instructions = loaded_instructions
    try:
        active_plugins.install(harness)
    except Exception:
        pass

    if hitl_approver is not None:
        from Application.HITL.AskHuman import register_ask_human_tool

        register_ask_human_tool(harness.tools, lambda req: str(hitl_approver("__ask_human__", req, Risk.READ)))

    return harness, active_log
