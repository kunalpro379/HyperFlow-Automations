from __future__ import annotations

from .EditTools import register_edit_tools
from .FilesystemTools import register_filesystem_tools
from .GitTools import register_git_tools
from .Registry import ToolRegistry
from .SearchTools import register_search_tools
from .ShellTool import register_shell_tools
from .VerificationTools import register_verification_tools
from .WebTools import register_web_tools
from Application.Planning.Plan import update_plan
from Application.HITL.Permission import Risk

_PRESETS = {
    "full": [
        "read_file", "list_dir", "write_file", "edit_file", "apply_patch",
        "search", "find_files", "find_symbol", "repo_map",
        "web_search", "fetch_url",
        "run_command", "run_tests", "run_linter", "run_typecheck", "build",
        "update_plan",
        "git_status", "git_diff", "git_log", "checkpoint", "revert_to_checkpoint",
    ],
    "minimal": ["read_file", "list_dir", "edit_file", "run_command"],
    "small-model": ["read_file", "edit_file", "run_command", "run_tests", "update_plan"],
}

_ALL_REGISTRARS = [
    register_filesystem_tools,
    register_edit_tools,
    register_search_tools,
    register_web_tools,
    register_shell_tools,
    register_verification_tools,
    register_git_tools,
]


def coding_tools(preset: str = "full") -> ToolRegistry:
    registry = ToolRegistry()
    for register in _ALL_REGISTRARS:
        register(registry)
    registry.register(update_plan, risk=Risk.WORKSPACE_WRITE)
    if preset == "full":
        return registry
    keep = set(_PRESETS.get(preset, _PRESETS["small-model"]))
    registry._tools = {k: v for k, v in registry._tools.items() if k in keep}
    return registry


def all_tool_names() -> list[str]:
    return _PRESETS["full"]
