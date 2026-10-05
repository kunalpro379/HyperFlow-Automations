"""
LangGraph State Manager executor.
Reads, writes, merges, or clears named state variables in the workflow context.
This is the low-code equivalent of LangGraph's TypedDict State.
"""
import json

# In-memory state store per workflow session
_STATE_STORE: dict = {}


def execute(data: dict) -> dict:
    operation = data.get("operation", "get")   # get | set | merge | delete | clear | list
    session_id = data.get("sessionId", "default")
    key = data.get("key", "")
    value = data.get("value", None)
    input_context = data.get("inputContext", {})

    # Resolve dynamic value
    if isinstance(value, str) and value.startswith("[") and value.endswith("]"):
        value = input_context.get(value[1:-1], value)

    if session_id not in _STATE_STORE:
        _STATE_STORE[session_id] = {}

    state = _STATE_STORE[session_id]

    try:
        if operation == "get":
            if key:
                return {"success": True, "output": {key: state.get(key)}}
            return {"success": True, "output": dict(state)}

        elif operation == "set":
            if not key:
                return {"error": "Key is required for 'set' operation."}
            state[key] = value
            return {"success": True, "output": {"key": key, "value": value, "session": session_id}}

        elif operation == "merge":
            # Merge entire inputContext or a provided dict into state
            merge_data = value if isinstance(value, dict) else input_context
            state.update(merge_data)
            return {"success": True, "output": {"merged_keys": list(merge_data.keys()), "total_keys": len(state)}}

        elif operation == "delete":
            if not key:
                return {"error": "Key is required for 'delete' operation."}
            removed = state.pop(key, None)
            return {"success": True, "output": {"deleted": key, "had_value": removed is not None}}

        elif operation == "clear":
            _STATE_STORE[session_id] = {}
            return {"success": True, "output": {"cleared": True, "session": session_id}}

        elif operation == "list":
            return {"success": True, "output": {"keys": list(state.keys()), "count": len(state)}}

        else:
            return {"error": f"Unknown operation '{operation}'. Use: get | set | merge | delete | clear | list"}

    except Exception as e:
        return {"error": f"State Manager failed: {str(e)}"}
