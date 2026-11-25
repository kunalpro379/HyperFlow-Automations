from __future__ import annotations

from dataclasses import dataclass


@dataclass
class AgentConfig:
    max_steps: int = 40
    context_budget: int = 12000
    compact_to: float = 0.8
    keep_recent_turns: int = 6
    max_protocol_errors: int = 4
    checkpoint_on_start: bool = True
    max_observation_lines: int = 200
    model_retries: int = 4
    sandbox: str = "local"
    sandbox_image: str = "python:3.12-slim"
    sandbox_copy: bool = False
    preset: str = "full"
    auto_approve: str = "workspace_write"
    deny_above: str = "dangerous"
    interactive: bool = False
    memory: bool = False
    memory_path: str = ""
    allow_delegate: bool = True
