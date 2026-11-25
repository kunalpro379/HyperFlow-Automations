from __future__ import annotations

import json
import re
import sys
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Callable

from .Permission import Risk

Approver = Callable[[str, dict, Risk], bool]


def deny_all(name: str, arguments: dict, risk: Risk) -> bool:
    return False


class PermissionStore:
    """Persistent 'always allow' grants, stored as JSON."""

    def __init__(self, path: str | Path):
        self.path = Path(path)
        self.tools: list[str] = []
        self.groups: list[str] = []
        self._load()

    def _load(self) -> None:
        try:
            data = json.loads(self.path.read_text(encoding="utf-8"))
            self.tools = list(data.get("tools", []))
            self.groups = list(data.get("groups", []))
        except (OSError, ValueError):
            pass

    def save(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self.path.write_text(json.dumps(
            {"tools": self.tools, "groups": self.groups}, indent=2),
            encoding="utf-8")

    def allows(self, name: str) -> bool:
        return name in self.tools or any(name.startswith(g) for g in self.groups)

    def grant_tool(self, name: str) -> None:
        if name not in self.tools:
            self.tools.append(name)
            self.save()

    def grant_group(self, prefix: str) -> None:
        if prefix not in self.groups:
            self.groups.append(prefix)
            self.save()

    def clear(self) -> None:
        self.tools, self.groups = [], []
        self.save()


def _clip(text: str, n: int = 90) -> str:
    text = " ".join(str(text).split())
    return text if len(text) <= n else text[: n - 1] + "…"


_BROWSER_ACTIONS = {
    "open": "Open a web page",
    "back": "Go back in browser history",
    "forward": "Go forward in browser history",
    "reload": "Reload the page",
    "read": "Read the page content",
    "snapshot": "Read the page structure",
    "click": "Click an element on the page",
    "dblclick": "Double-click an element",
    "fill": "Type text into a field",
    "type": "Type into a field",
    "press": "Press a keyboard key",
    "keyboard": "Send keyboard input",
    "hover": "Hover over an element",
    "focus": "Focus an element",
    "select": "Choose an option in a dropdown",
    "check": "Check a checkbox",
    "uncheck": "Uncheck a checkbox",
    "scroll": "Scroll the page",
    "drag": "Drag an element",
    "upload": "Upload a file to the page",
    "mouse": "Move the mouse",
    "find": "Find an element on the page",
    "wait_ms": "Wait briefly",
    "wait_for_selector": "Wait for an element to appear",
    "wait_for_text": "Wait for text to appear",
    "wait_for_load": "Wait for the page to finish loading",
    "screenshot": "Take a screenshot",
    "pdf": "Save the page as PDF",
    "record": "Record browser activity",
    "download": "Download a file",
    "diff": "Compare page snapshots",
    "cookies": "Read browser cookies",
    "storage": "Read browser storage",
    "network": "Inspect network activity",
    "set": "Change a browser setting",
    "clipboard": "Access the clipboard",
    "eval": "Run JavaScript on the page",
    "pushstate": "Change the page URL",
    "tab_new": "Open a new browser tab",
    "tab_list": "List open tabs",
    "tab_switch": "Switch browser tabs",
    "tab_close": "Close a browser tab",
    "frame": "Switch to a page frame",
    "dialog": "Handle a browser dialog",
    "console": "Read the browser console",
    "errors": "Read page errors",
    "highlight": "Highlight an element",
    "inspect": "Inspect an element",
    "trace": "Record a performance trace",
    "profiler": "Profile page performance",
    "vitals": "Read page vitals",
    "react": "Inspect React state",
    "a11y": "Read accessibility tree",
    "session": "Manage browser sessions",
    "state": "Save or restore browser state",
    "auth": "Handle site authentication",
    "profiles": "Manage browser profiles",
    "confirm": "Confirm a pending browser action",
    "deny": "Deny a pending browser action",
    "skills": "List browser skills",
    "mcp": "Start the browser MCP server",
    "webmcp": "Discover page tools",
    "flow_list": "List recorded browser flows",
    "flow_run": "Replay a recorded flow",
    "flow_steps": "Inspect flow steps",
    "flow_save": "Save a browser flow",
    "chat": "Browser chat command",
    "batch": "Run browser commands in batch",
    "plugin": "Manage browser plugins",
    "stream": "Stream the browser view",
    "dashboard": "Open the browser dashboard",
    "install": "Install the browser",
    "upgrade": "Upgrade the browser",
    "doctor": "Check browser health",
    "connect": "Connect to a browser",
    "close": "Close the browser",
    "tools_profiles": "List browser profiles",
    "get_text": "Read text from an element",
    "get_url": "Read the current page URL",
    "get_title": "Read the page title",
}

_BUILTIN_ACTIONS = {
    "read_file": "Read a file",
    "write_file": "Write a file",
    "edit_file": "Edit a file",
    "apply_patch": "Apply a patch to files",
    "list_dir": "List a directory",
    "find_files": "Search for files",
    "search": "Search file contents",
    "find_symbol": "Find a code symbol",
    "repo_map": "Map the repository",
    "run_tests": "Run the test suite",
    "run_linter": "Run the linter",
    "run_typecheck": "Run the type checker",
    "build": "Build the project",
    "run_command": "Run a shell command",
    "shell": "Run a shell command",
    "update_plan": "Update the task plan",
    "delegate": "Delegate work to a sub-agent",
    "remember": "Save a fact to memory",
    "recall": "Search memory",
    "forget": "Delete a memory",
    "past_runs": "Look up past runs",
    "load_skill": "Load a skill's instructions",
}


def _tool_command(name: str) -> str:
    """Strip mcp_<server>_ and agent_browser_ prefixes to get the verb."""
    if name.startswith("mcp_"):
        parts = name.split("_", 2)
        rest = parts[2] if len(parts) > 2 else name
        if rest.startswith("agent_browser_"):
            rest = rest[len("agent_browser_"):]
        return rest
    return name


def _humanize(name: str, arguments: dict) -> tuple[str, list[str]]:
    """Return (human title, detail lines) for an approval prompt."""
    cmd = _tool_command(name)
    details: list[str] = []

    if name.startswith("mcp_agent-browser"):
        title = _BROWSER_ACTIONS.get(cmd, f"Browser action: {cmd}")
        if cmd == "open" and arguments.get("url"):
            details.append(f"page: {_clip(arguments['url'], 110)}")
        elif cmd in ("click", "fill", "type", "select", "check", "uncheck",
                     "hover", "focus", "get_text") and arguments.get("selector"):
            details.append(f"element: {_clip(arguments['selector'], 80)}")
            if arguments.get("text"):
                details.append(f"text: {_clip(arguments['text'], 80)}")
        elif cmd == "eval":
            script = str(arguments.get("script", ""))
            line = ""
            for raw in script.splitlines():
                s = raw.strip()
                if not s or s in ("(() => {", "{", "}", "})()", ")();", "})()"):
                    continue
                line = s
                break
            details.append(f"script: {_clip(line or script, 110)}")
        elif cmd == "press" and arguments.get("key"):
            details.append(f"key: {arguments['key']}")
        elif cmd in ("wait_for_selector",) and arguments.get("selector"):
            details.append(f"waiting for: {_clip(arguments['selector'], 80)}")
        elif cmd == "screenshot" and arguments.get("path"):
            details.append(f"saves to: {arguments['path']}")
        if arguments.get("session"):
            details.append(f"session: {arguments['session']}")
        return title, details

    if name.startswith("mcp_aspose"):
        prefix = "mcp_aspose-cells_"
        tool = name[len(prefix):] if name.startswith(prefix) else name
        friendly = {
            "inspect_workbook": "Inspect an Excel workbook",
            "read_range": "Read cells from a workbook",
            "search_workbook": "Search a workbook",
            "apply_workbook_plan": "Modify an Excel workbook",
            "audit_workbook": "Audit a workbook",
            "convert_workbook": "Convert a workbook",
            "render_workbook": "Render a workbook to image",
        }
        title = friendly.get(tool, f"Excel: {tool}")
        for key in ("output_path", "target", "range", "sheet_name"):
            if arguments.get(key):
                details.append(f"{key}: {_clip(arguments[key], 80)}")
                break
        return title, details

    title = _BUILTIN_ACTIONS.get(name, name.replace("_", " "))
    for key in ("path", "file", "command", "cmd", "url", "query", "pattern"):
        if arguments.get(key):
            label = "file" if key == "path" and name in (
                "write_file", "edit_file", "apply_patch") else key
            details.append(f"{label}: {_clip(arguments[key], 100)}")
            break
    if name in ("run_command", "shell", "run_tests", "run_linter",
                "run_typecheck", "build") and arguments.get("command"):
        details = [f"command: {_clip(arguments['command'], 110)}"]
    return title, details


def _group_prefix(name: str) -> str | None:
    if name.startswith("mcp_agent-browser"):
        return "mcp_agent-browser_"
    if name.startswith("mcp_aspose"):
        return "mcp_aspose-cells_"
    return None


def _risk_label(risk: Risk) -> str:
    return {Risk.READ: "read-only", Risk.WORKSPACE_WRITE: "workspace change",
            Risk.EXTERNAL: "external/network", Risk.DANGEROUS: "sensitive"}.get(
                risk, risk.name)


def make_console_approver(store: PermissionStore | None = None) -> Approver:
    def approver(name: str, arguments: dict, risk: Risk) -> bool:
        if store is not None and store.allows(name):
            return True
        from Application.Cli.Console import pause_spinners, resume_spinners
        pause_spinners()
        try:
            sys.stdout.write("\r\x1b[2K")
            sys.stdout.flush()
            title, details = _humanize(name, arguments or {})
            print()
            print(f"  ⚠  {title}   [{_risk_label(risk).upper()}]")
            for line in details:
                print(f"     {line}")
            print(f"     tool: {name}")
            group = _group_prefix(name)
            choices = "[y] allow once   [a] always this tool   [n] deny"
            if group:
                choices += "   [g] always this whole group"
            print(f"     {choices}")
            try:
                answer = input("     ▸ ").strip().lower()
            except (EOFError, KeyboardInterrupt):
                return False
            if answer in ("y", "yes"):
                return True
            if answer in ("a", "always") and store is not None:
                store.grant_tool(name)
                print(f"     ✓ will always allow {name}")
                return True
            if answer in ("g", "group") and store is not None and group:
                store.grant_group(group)
                print(f"     ✓ will always allow {group}*")
                return True
            return False
        finally:
            resume_spinners()

    return approver


def console_approver(name: str, arguments: dict, risk: Risk) -> bool:
    return make_console_approver()(name, arguments, risk)


@dataclass
class Decision:
    allowed: bool
    risk: Risk
    reason: str
    asked: bool = False


class PermissionPolicy:
    def __init__(self, auto_approve: Risk = Risk.WORKSPACE_WRITE,
                 approver: Approver = deny_all,
                 deny_above: Risk = Risk.DANGEROUS):
        self.auto_approve = auto_approve
        self.approver = approver
        self.deny_above = deny_above

    def check(self, name: str, arguments: dict, risk: Risk) -> Decision:
        if risk > self.deny_above:
            return Decision(False, risk, f"{risk.name} actions are disabled by policy", asked=False)
        if risk <= self.auto_approve:
            return Decision(True, risk, f"auto-approved ({risk.name} <= {self.auto_approve.name})", asked=False)
        allowed = bool(self.approver(name, arguments, risk))
        reason = "approved by user" if allowed else "denied by user"
        return Decision(allowed, risk, reason, asked=True)
