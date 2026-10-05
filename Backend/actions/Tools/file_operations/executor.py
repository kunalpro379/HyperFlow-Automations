"""
Tools — File Operations executor.
Read, write, append, list, delete files on the local filesystem.
"""
import json
import os


def execute(data: dict) -> dict:
    operation = data.get("operation", "read")  # read | write | append | list | delete
    filepath = data.get("filepath", "")
    content = data.get("content", "")
    encoding = data.get("encoding", "utf-8")
    input_context = data.get("inputContext", {})

    # Resolve dynamic filepath
    if isinstance(filepath, str) and filepath.startswith("[") and filepath.endswith("]"):
        filepath = str(input_context.get(filepath[1:-1], filepath))

    # Resolve dynamic content
    if isinstance(content, str) and content.startswith("[") and content.endswith("]"):
        val = input_context.get(content[1:-1], content)
        content = val if isinstance(val, str) else json.dumps(val, indent=2)

    try:
        if operation == "list":
            target = filepath or "."
            entries = os.listdir(target)
            return {"success": True, "output": {"entries": entries, "count": len(entries), "directory": target}}

        if not filepath:
            return {"error": "Filepath is required."}

        if operation == "read":
            with open(filepath, "r", encoding=encoding, errors="ignore") as f:
                text = f.read()
            return {"success": True, "output": {"content": text[:10000], "path": filepath, "size_bytes": len(text)}}

        elif operation == "write":
            content_str = content if isinstance(content, str) else json.dumps(content, indent=2)
            with open(filepath, "w", encoding=encoding) as f:
                f.write(content_str)
            return {"success": True, "output": {"written_to": filepath, "bytes": len(content_str)}}

        elif operation == "append":
            content_str = content if isinstance(content, str) else json.dumps(content)
            with open(filepath, "a", encoding=encoding) as f:
                f.write(content_str + "\n")
            return {"success": True, "output": {"appended_to": filepath}}

        elif operation == "delete":
            os.remove(filepath)
            return {"success": True, "output": {"deleted": filepath}}

        else:
            return {"error": f"Unknown operation '{operation}'. Use: read | write | append | list | delete"}

    except FileNotFoundError:
        return {"error": f"File not found: {filepath}"}
    except PermissionError:
        return {"error": f"Permission denied: {filepath}"}
    except Exception as e:
        return {"error": f"File operation failed: {str(e)}"}
