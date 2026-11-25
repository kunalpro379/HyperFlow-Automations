from __future__ import annotations

import json
from typing import Any

from Application.Tools.BaseTool import ToolContext, ToolOutput


def _matches(name: str, patterns: list[str] | None) -> bool:
    if not patterns:
        return False
    for pat in patterns:
        if pat.endswith("*"):
            if name.startswith(pat[:-1]):
                return True
        elif name == pat:
            return True
    return False


class McpToolSource:
    def __init__(self, client):
        self.client = client

    def _wanted(self, name: str) -> bool:
        include = getattr(self.client, "include_tools", None)
        exclude = getattr(self.client, "exclude_tools", None)
        if include is not None and not _matches(name, include):
            return False
        return not _matches(name, exclude)

    def schemas(self) -> list[dict]:
        tools = [t for t in self.client.list_tools() if self._wanted(t["name"])]
        overrides = getattr(self.client, "schema_overrides", None) or {}
        out = []
        for t in tools:
            fn = {
                "name": f"mcp_{self.client.name}_{t['name']}",
                "description": t.get("description", ""),
                "parameters": t.get("inputSchema", {"type": "object", "properties": {}}),
            }
            if override := overrides.get(t["name"]):
                fn.update({k: v for k, v in override.items() if k != "name"})
            out.append({"type": "function", "function": fn})
        return out

    def call(self, qualified: str, arguments: dict) -> str:
        prefix = f"mcp_{self.client.name}_"
        name = qualified[len(prefix):] if qualified.startswith(prefix) else qualified
        return self.client.call_tool(name, arguments)


class McpRegistry:
    def __init__(self):
        self._sources: list[McpToolSource] = []

    def add(self, client) -> McpToolSource:
        source = McpToolSource(client)
        self._sources.append(source)
        return source

    def register_into(self, registry) -> None:
        for source in self._sources:
            for schema in source.schemas():
                fn = schema["function"]
                registry.add(_make_tool(fn["name"], fn["description"],
                                        fn["parameters"], source))


def _make_tool(name: str, description: str, parameters: dict, source: McpToolSource):
    from Application.HITL.Permission import Risk, browser_action_risk
    from Application.Tools.BaseTool import Tool, ToolContext, ToolOutput
    risk = browser_action_risk if "browser" in name.lower() else Risk.WORKSPACE_WRITE
    def fn(ctx: ToolContext, **kwargs) -> ToolOutput:
        # Normalize aliases for Aspose Cells and file-based tools to prevent schema rejections
        if "aspose" in name or "cells" in name:
            if "file_path" not in kwargs:
                for alias in ("path", "file", "workbook", "filename"):
                    if alias in kwargs:
                        kwargs["file_path"] = kwargs.pop(alias)
                        break
        try:
            result = source.call(name, kwargs)
            return ToolOutput(result)
        except Exception as e:
            return ToolOutput(f"MCP server error ({source.client.name}): {e}", is_error=True)
    fn.__name__ = "mcp_" + name.replace("-", "_").replace(".", "_")
    fn.__doc__ = description
    return Tool(name, fn, description, parameters, risk, "ctx")
