"""
LangGraph Tool Node executor.
Executes a built-in or custom tool requested by the LLM agent.
Supported tools: calculator, string_ops, json_transform, wikipedia
"""
import json


def execute(data: dict) -> dict:
    tool_name = data.get("toolName", "calculator")
    tool_input = data.get("toolInput", "")
    input_context = data.get("inputContext", {})

    # Resolve dynamic variable  [varname]
    if isinstance(tool_input, str) and tool_input.startswith("[") and tool_input.endswith("]"):
        tool_input = input_context.get(tool_input[1:-1], tool_input)

    try:
        if tool_name == "calculator":
            result = eval(str(tool_input), {"__builtins__": {}})
            return {"success": True, "output": {"tool": tool_name, "result": result}}

        elif tool_name == "string_ops":
            op = data.get("operation", "upper")
            text = str(tool_input)
            ops = {"upper": text.upper, "lower": text.lower, "len": lambda: len(text), "reverse": lambda: text[::-1]}
            result = ops.get(op, lambda: text)()
            return {"success": True, "output": {"tool": tool_name, "operation": op, "result": result}}

        elif tool_name == "json_transform":
            if isinstance(tool_input, str):
                tool_input = json.loads(tool_input)
            path = data.get("jsonPath", "")
            if path:
                for key in path.split("."):
                    tool_input = tool_input[key] if isinstance(tool_input, dict) else tool_input[int(key)]
            return {"success": True, "output": {"extracted": tool_input}}

        elif tool_name == "wikipedia":
            import urllib.request
            query = str(tool_input).replace(" ", "_")
            url = f"https://en.wikipedia.org/w/api.php?action=query&titles={query}&prop=extracts&exintro&explaintext&format=json"
            with urllib.request.urlopen(url) as res:
                body = json.loads(res.read().decode())
            pages = body.get("query", {}).get("pages", {})
            page = next(iter(pages.values()))
            extract = page.get("extract", "No content found.")[:3000]
            return {"success": True, "output": {"title": page.get("title"), "content": extract}}

        else:
            return {"error": f"Unknown tool '{tool_name}'. Supported: calculator, string_ops, json_transform, wikipedia"}

    except Exception as e:
        return {"error": f"Tool '{tool_name}' failed: {str(e)}"}
