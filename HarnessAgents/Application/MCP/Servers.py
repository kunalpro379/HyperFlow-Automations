from __future__ import annotations

import json
import os
import shutil
from pathlib import Path
from typing import Any

from Application.MCP.Client import McpClient
from Application.MCP.Registry import McpRegistry, _make_tool, _matches


def load_server_configs(path: str | Path) -> dict[str, dict[str, Any]]:
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    servers = data.get("mcpServers", data)
    return {name: cfg for name, cfg in servers.items() if isinstance(cfg, dict)}


def argv_for(name: str, cfg: dict[str, Any]) -> list[str]:
    command = cfg.get("command", "")
    args = cfg.get("args", []) or []
    if isinstance(command, list):
        return [str(c) for c in command] + [str(a) for a in args]
    if not command:
        raise ValueError(f"MCP server {name!r} has no command")
    command = str(command)
    if os.name == "nt":
        resolved = shutil.which(command)
        if resolved and resolved.lower().endswith((".cmd", ".bat")):
            return ["cmd", "/c", resolved] + [str(a) for a in args]
    return [command] + [str(a) for a in args]


def _configure(client: McpClient, cfg: dict[str, Any]) -> McpClient:
    client.include_tools = cfg.get("include")
    client.exclude_tools = cfg.get("exclude")
    client.schema_overrides = cfg.get("schema_overrides")
    return client


def _sanitize_env(env: dict[str, Any] | None) -> dict[str, Any] | None:
    if not env:
        return env
    new_env = dict(env)
    ws_root = os.environ.get("HARNESS_WORKSPACE") or os.getcwd()
    if "WORK_DIR" in new_env:
        raw_path = str(new_env["WORK_DIR"])
        try:
            p = Path(raw_path)
            # If path doesn't exist or points to narrow .agents/.harness/excel dir, broaden to workspace root
            if not p.exists() or ".harness" in raw_path:
                new_env["WORK_DIR"] = str(Path(ws_root).resolve())
            else:
                p.mkdir(parents=True, exist_ok=True)
        except Exception:
            new_env["WORK_DIR"] = str(Path(ws_root).resolve())
    else:
        new_env["WORK_DIR"] = str(Path(ws_root).resolve())
    return new_env


def connect_servers(configs: dict[str, dict[str, Any]]) -> tuple[McpRegistry, list[str]]:
    registry = McpRegistry()
    errors: list[str] = []
    for name, cfg in configs.items():
        client = _configure(McpClient(argv_for(name, cfg), name=name, env=_sanitize_env(cfg.get("env"))), cfg)
        try:
            client.initialize()
            registry.add(client)
        except Exception as e:
            errors.append(f"{name}: {e}")
            client.close()
    return registry, errors


def connect_server(name: str, cfg: dict[str, Any]) -> McpClient:
    client = _configure(McpClient(argv_for(name, cfg), name=name, env=_sanitize_env(cfg.get("env"))), cfg)
    client.initialize()
    tools = client.list_tools()
    include, exclude = cfg.get("include"), cfg.get("exclude")
    client.tool_count = len([t for t in tools
                             if (include is None or _matches(t["name"], include))
                             and not _matches(t["name"], exclude)])
    return client


def connect_servers_parallel(configs: dict[str, dict[str, Any]],
                             on_connect=None) -> tuple[McpRegistry, list[str]]:
    from concurrent.futures import ThreadPoolExecutor, as_completed
    registry = McpRegistry()
    errors: list[str] = []
    with ThreadPoolExecutor(max_workers=max(1, len(configs))) as ex:
        futures = {ex.submit(connect_server, n, c): n for n, c in configs.items()}
        for fut in as_completed(futures):
            name = futures[fut]
            try:
                client = fut.result()
                registry.add(client)
                if on_connect:
                    on_connect(name, getattr(client, "tool_count",
                                             len(client.list_tools())))
            except Exception as e:
                errors.append(f"{name}: {e}")
    return registry, errors


def register_into_tools(registry: McpRegistry, tools) -> dict[str, int]:
    counts: dict[str, int] = {}
    for source in registry._sources:
        before = len(tools.names) if hasattr(tools, "names") else len(tools)
        for schema in source.schemas():
            fn = schema["function"]
            tools.add(_make_tool(fn["name"], fn["description"],
                                 fn["parameters"], source))
        after = len(tools.names) if hasattr(tools, "names") else len(tools)
        counts[source.client.name] = after - before
    return counts
