"""
LangChain Chat Memory Buffer executor.
Stores, retrieves, and clears conversation history per session ID.
"""

# In-memory conversation history (could be swapped to Redis/SQLite)
_MEMORY: dict = {}


def execute(data: dict) -> dict:
    operation = data.get("operation", "get")   # add | get | clear | summary
    session_id = data.get("sessionId", "default")
    message = data.get("message", "")
    role = data.get("role", "user")            # user | assistant | system
    input_context = data.get("inputContext", {})

    # Resolve dynamic message
    if isinstance(message, str) and message.startswith("[") and message.endswith("]"):
        val = input_context.get(message[1:-1], message)
        message = val if isinstance(val, str) else str(val)

    if session_id not in _MEMORY:
        _MEMORY[session_id] = []

    history = _MEMORY[session_id]

    try:
        if operation == "add":
            if not message:
                return {"error": "Message is required for 'add' operation."}
            history.append({"role": role, "content": message})
            return {"success": True, "output": {"session_id": session_id, "total_messages": len(history)}}

        elif operation == "get":
            return {"success": True, "output": {"session_id": session_id, "history": history, "total_messages": len(history)}}

        elif operation == "clear":
            _MEMORY[session_id] = []
            return {"success": True, "output": {"session_id": session_id, "cleared": True}}

        elif operation == "summary":
            # Simple concatenated summary without LLM
            parts = [f"{m['role'].upper()}: {m['content']}" for m in history]
            return {"success": True, "output": {"session_id": session_id, "summary": "\n".join(parts), "total_messages": len(history)}}

        else:
            return {"error": f"Unknown operation '{operation}'. Use: add | get | clear | summary"}

    except Exception as e:
        return {"error": f"Chat Memory failed: {str(e)}"}
