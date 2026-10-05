"""
LangGraph Conditional Router executor.
Evaluates a Python expression against the current context and returns
the chosen branch name so the server can route to the correct next node.
"""


def execute(data: dict) -> dict:
    condition = data.get("condition", "")
    input_context = data.get("inputContext", {})
    branch_true = data.get("branchTrue", "branch_a")
    branch_false = data.get("branchFalse", "branch_b")

    if not condition:
        return {"error": "No condition expression provided. Example: 'len(scraped) > 100'"}

    try:
        # Safe eval — only variables from workflow context are accessible
        result = eval(condition, {"__builtins__": {}, "len": len, "str": str, "int": int, "float": float}, input_context)
        chosen = branch_true if result else branch_false
        return {
            "success": True,
            "output": {
                "condition": condition,
                "evaluated_to": bool(result),
                "chosen_branch": chosen,
            }
        }
    except Exception as e:
        return {"error": f"Condition evaluation failed: {str(e)}"}
