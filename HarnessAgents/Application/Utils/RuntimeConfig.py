"""Dynamic JSON configuration and roster loader/writer for Hyperflow HarnessAgents."""
from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any, Optional

from Application.Env import load_env

load_env()


def harness_root() -> Path:
    return Path(__file__).resolve().parents[2]


def _read_json(path: Path) -> dict[str, Any]:
    if not path.is_file():
        return {}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def _deep_merge(base: dict[str, Any], override: dict[str, Any]) -> dict[str, Any]:
    merged = dict(base)
    for key, val in override.items():
        if isinstance(val, dict) and isinstance(merged.get(key), dict):
            merged[key] = _deep_merge(merged[key], val)
        else:
            merged[key] = val
    return merged


def load_runtime_config(workspace: Optional[Path] = None) -> dict[str, Any]:
    """Load runtime config from HarnessAgents/.agents/config/runtime.json with workspace & env overrides."""
    base = _read_json(harness_root() / ".agents" / "config" / "runtime.json")
    if workspace is not None:
        ws_cfg = _read_json(Path(workspace).resolve() / ".agents" / "config" / "runtime.json")
        base = _deep_merge(base, ws_cfg)

    agent = dict(base.get("agent") or {})
    server = dict(base.get("server") or {})
    adapt = dict(base.get("adaptation") or {})

    if os.environ.get("HARNESS_PROVIDER"):
        base["default_provider"] = os.environ["HARNESS_PROVIDER"]
    if os.environ.get("NEMOTRON_MODEL"):
        base["default_model"] = os.environ["NEMOTRON_MODEL"]
    if os.environ.get("HARNESS_SANDBOX"):
        agent["sandbox"] = os.environ["HARNESS_SANDBOX"]
    if os.environ.get("HARNESS_PRESET"):
        agent["preset"] = os.environ["HARNESS_PRESET"]
    if os.environ.get("HARNESS_PORT") and os.environ["HARNESS_PORT"].isdigit():
        server["port"] = int(os.environ["HARNESS_PORT"])
    if os.environ.get("HARNESS_HOST"):
        server["host"] = os.environ["HARNESS_HOST"]
    if "HARNESS_MAX_STEPS" in os.environ:
        raw = os.environ["HARNESS_MAX_STEPS"].strip()
        agent["max_steps"] = int(raw) if raw.isdigit() and int(raw) > 0 else None

    base["agent"] = agent
    base["server"] = server
    base["adaptation"] = adapt

    # Flat convenience keys for existing callers
    for k in ("preset", "sandbox", "sandbox_image", "max_steps", "context_budget", "cli_context_budget"):
        if k in agent:
            base[k] = agent[k]
    return base


def save_runtime_config(updates: dict[str, Any], workspace: Optional[Path] = None) -> dict[str, Any]:
    """Persist runtime config updates to .agents/config/runtime.json and return merged result."""
    target = (
        Path(workspace).resolve() / ".agents" / "config" / "runtime.json"
        if workspace is not None
        else harness_root() / ".agents" / "config" / "runtime.json"
    )
    current = _read_json(target)
    merged = _deep_merge(current, updates)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(merged, indent=2) + "\n", encoding="utf-8")
    return load_runtime_config(workspace)


def load_agent_roster(workspace: Optional[Path] = None) -> dict[str, dict[str, Any]]:
    """Load dynamic subagent roster from .agents/subagents/roster.json files."""
    roster: dict[str, dict[str, Any]] = {}
    candidates = [harness_root() / ".agents" / "subagents" / "roster.json"]
    if workspace is not None:
        ws_roster = Path(workspace).resolve() / ".agents" / "subagents" / "roster.json"
        if ws_roster.resolve() != candidates[0].resolve():
            candidates.append(ws_roster)
    for path in candidates:
        for name, spec in _read_json(path).items():
            if isinstance(spec, dict):
                roster[name] = spec
    return roster


def save_agent_roster(roster: dict[str, dict[str, Any]], workspace: Optional[Path] = None) -> dict[str, dict[str, Any]]:
    """Persist subagent roster entries to .agents/subagents/roster.json."""
    target = (
        Path(workspace).resolve() / ".agents" / "subagents" / "roster.json"
        if workspace is not None
        else harness_root() / ".agents" / "subagents" / "roster.json"
    )
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(roster, indent=2) + "\n", encoding="utf-8")
    return load_agent_roster(workspace)


def a2a_endpoints_from_env() -> list[str]:
    """Read comma-separated A2A endpoints from HARNESS_A2A_ENDPOINTS."""
    raw = os.environ.get("HARNESS_A2A_ENDPOINTS", "").strip()
    return [ep.strip() for ep in raw.split(",") if ep.strip()] if raw else []
