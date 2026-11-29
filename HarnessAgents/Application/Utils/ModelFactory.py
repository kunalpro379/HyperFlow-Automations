"""Config-driven model provider resolution for CLI and Webserver."""
from __future__ import annotations

import sys
from pathlib import Path
from typing import Optional

from Application.Env import load_env
from Application.Utils.RuntimeConfig import load_runtime_config


def default_model_name(workspace: Optional[Path] = None) -> str:
    """Return configured default model ID without hardcoding in code."""
    return str(load_runtime_config(workspace).get("default_model", ""))


def resolve_model(
    model_name: Optional[str] = None,
    default_model: Optional[str] = None,
    workspace: Optional[Path] = None,
):
    """Resolve UI/alias/explicit model ID via ModelRegistry and runtime.json."""
    load_env()
    import os
    from Application.LLM import ModelRegistry

    cfg = load_runtime_config(workspace)
    aliases = cfg.get("model_aliases") or {}
    fallback = default_model or cfg.get("default_model") or None
    target = aliases.get(model_name or "", model_name or fallback)
    provider = str(cfg.get("default_provider") or os.environ.get("HARNESS_PROVIDER", "nemotron"))
    api_key = os.environ.get("NVIDIA_API_KEY", "")
    extra = {"api_key": api_key} if api_key else {}
    return ModelRegistry.create(provider, model=target, **extra)


def build_cli_model(args) -> object:
    """Instantiate model provider from parsed CLI arguments."""
    from Application.LLM import ModelRegistry

    if args.provider == "scripted":
        from Application.LLM.HuggingFaceModel import ScriptedModel

        replies = [line.strip() for line in sys.stdin if line.strip()] if not args.task else []
        return ScriptedModel(replies)
    extra = {"api_key": args.api_key} if getattr(args, "api_key", None) else {}
    return ModelRegistry.create(args.provider, model=args.model or None, **extra)
