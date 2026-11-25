from __future__ import annotations

from pathlib import Path


def agents_dir(workspace: str | Path) -> Path:
    return Path(workspace).resolve() / ".agents"


def state_dir(workspace: str | Path) -> Path:
    """Runtime state root: .agents/.harness preferred, legacy .harness fallback."""
    ws = Path(workspace).resolve()
    preferred = ws / ".agents" / ".harness"
    if preferred.exists():
        return preferred
    legacy = ws / ".harness"
    if legacy.exists():
        return legacy
    return preferred


def skills_dir(workspace: str | Path) -> Path:
    return agents_dir(workspace) / "skills"


def plugins_dir(workspace: str | Path) -> Path:
    agents = agents_dir(workspace) / "plugins"
    if agents.exists():
        return agents
    return Path(workspace).resolve() / ".harness" / "plugins"
