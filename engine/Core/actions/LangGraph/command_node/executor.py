"""
LangGraph Command API Executor.
Implements:
- Combined State Update + Goto Routing: Command(update={...}, goto="next_node")
- Subgraph to Parent Graph Routing: Command(update={...}, goto="parent_node", graph=Command.PARENT)
- Tool-to-State Update propagation: Command inside tools updating messages + custom state keys
"""
from typing import Any, Dict, List, Optional


def execute(node_data: Dict[str, Any]) -> Dict[str, Any]:
    try:
        update_data = node_data.get("update", {}) or {}
        goto_target = node_data.get("goto") or node_data.get("destination")
        graph_scope = node_data.get("graph_scope", "current")  # 'current' | 'parent' (Command.PARENT)
        is_tool_call = node_data.get("is_tool_call", False)
        tool_call_id = node_data.get("tool_call_id")

        # If incoming payload provided
        payload = node_data.get("payload", {})
        if not update_data and isinstance(payload, dict):
            update_data = payload.get("update", payload)

        if not goto_target and isinstance(payload, dict):
            goto_target = payload.get("goto")

        # Fallback default goto if empty
        if not goto_target:
            goto_target = node_data.get("default_goto", "END")

        result: Dict[str, Any] = {
            "success": True,
            "command": {
                "update": update_data,
                "goto": goto_target,
                "graph": "Command.PARENT" if graph_scope == "parent" else "CURRENT",
            },
            "state_update": update_data,
            "next_node": goto_target,
            "is_parent_hop": graph_scope == "parent",
        }

        # If executed from inside a tool conforming to LangGraph ToolCommand pattern:
        if is_tool_call:
            # LangGraph requires a ToolMessage matching tool_call_id
            tool_msg = {
                "role": "tool",
                "tool_call_id": tool_call_id or "call_command",
                "content": str(node_data.get("tool_result", "Executed Command successfully"))
            }
            messages = list(update_data.get("messages", []))
            messages.append(tool_msg)
            result["command"]["update"]["messages"] = messages
            result["tool_message"] = tool_msg

        return result
    except Exception as e:
        return {"error": f"LangGraph Command execution failed: {str(e)}"}
