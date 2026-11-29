from __future__ import annotations

from dataclasses import dataclass


@dataclass
class AgentConfig:
    max_steps: int | None = None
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
    background_tasks: bool = True
    background_max_concurrency: int = 4
    background_timeout: float = float("inf")
    background_wait_for_completion: bool = True
    background_wait_timeout: float = 180.0
    background_always: tuple = ()
    background_never: tuple = ("update_plan",)
    background_agentic: bool = True
    background_depth: int = 0
    background_max_depth: int = 3
    background_agent_max_steps: int = 40
    multi_agent: bool = True
    agent_roster: dict | None = None
    a2a_endpoints: list[str] | None = None
    context_manager: object = None
    conversation_manager: object = None
    invocation_limits: dict | None = None
    is_subagent: bool = False
    subagent_id: str = ""
    subagent_role: str = ""
