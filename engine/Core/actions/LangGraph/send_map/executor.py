"""
LangGraph Send / Fan-Out Map-Reduce executor.
Splits a list from context into individual items and processes each using a template.
Equivalent to LangGraph's Send() primitive for dynamic parallel work.
"""
import json


def execute(data: dict) -> dict:
    """
    Fan-out: takes a list variable, applies an output_template to each item,
    and returns an array of results.
    Fan-in: merges multiple context variables into one list.
    """
    operation = data.get("operation", "fanout")  # fanout | fanin | transform
    input_var = data.get("inputVar", "")
    output_template = data.get("outputTemplate", "{item}")
    input_context = data.get("inputContext", {})
    merge_vars = data.get("mergeVars", "")   # comma-separated for fanin

    try:
        if operation == "fanout":
            # Get the list to split
            items = input_context.get(input_var, [])
            if isinstance(items, str):
                try:
                    items = json.loads(items)
                except:
                    items = [items]
            if not isinstance(items, list):
                items = [items]

            # Apply the template to each item
            results = []
            for i, item in enumerate(items):
                try:
                    rendered = output_template.format(
                        item=item,
                        index=i,
                        **({k: v for k, v in input_context.items() if isinstance(k, str)})
                    )
                except:
                    rendered = str(item)
                results.append({"index": i, "item": item, "rendered": rendered})

            return {
                "success": True,
                "output": {
                    "operation": "fanout",
                    "source": input_var,
                    "total_items": len(results),
                    "results": results
                }
            }

        elif operation == "fanin":
            # Merge multiple named variables into a single list
            var_names = [v.strip() for v in merge_vars.split(",") if v.strip()]
            merged = []
            for var in var_names:
                val = input_context.get(var)
                if isinstance(val, list):
                    merged.extend(val)
                elif val is not None:
                    merged.append(val)
            return {
                "success": True,
                "output": {
                    "operation": "fanin",
                    "merged_from": var_names,
                    "result": merged,
                    "count": len(merged)
                }
            }

        elif operation == "transform":
            # Apply a Python expression to each item in a list
            items = input_context.get(input_var, [])
            if not isinstance(items, list):
                items = [items]
            expr = data.get("expression", "item")
            results = []
            for item in items:
                try:
                    result = eval(expr, {"__builtins__": {}, "str": str, "int": int, "len": len, "item": item})
                    results.append(result)
                except Exception as e:
                    results.append(f"ERROR: {e}")
            return {"success": True, "output": {"transformed": results, "count": len(results)}}

        else:
            return {"error": f"Unknown operation '{operation}'. Use: fanout | fanin | transform"}

    except Exception as e:
        return {"error": f"Send/Map-Reduce failed: {str(e)}"}
