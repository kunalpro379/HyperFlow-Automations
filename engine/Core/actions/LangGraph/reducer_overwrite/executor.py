"""
LangGraph Reducer & Overwrite Action Executor.
Implements:
- Reducer operations (add/append, merge dicts, custom reducer, replace/overwrite)
- Bypass reducers with Overwrite (__overwrite__)
- State isolation / private state passing
"""
from typing import Any, Dict, List
import copy


def execute(node_data: Dict[str, Any]) -> Dict[str, Any]:
    try:
        current_state = node_data.get("current_state", {}) or {}
        incoming_updates = node_data.get("updates", {}) or {}
        mode = node_data.get("mode", "reduce")  # 'reduce' | 'overwrite' | 'private_state'
        key_strategy = node_data.get("key_strategy", {}) or {}
        # key_strategy example: {"messages": "append", "counter": "sum", "metadata": "merge"}

        # If incoming_updates is empty, check payload / inputs
        if not incoming_updates:
            incoming_updates = node_data.get("payload", {}) or {}

        # Handle Overwrite bypass specifically
        if mode == "overwrite":
            target_key = node_data.get("target_key")
            overwrite_value = node_data.get("overwrite_value")
            if target_key:
                new_state = copy.deepcopy(current_state)
                # Supports LangGraph __overwrite__ convention
                new_state[target_key] = overwrite_value
                return {
                    "success": True,
                    "updated_state": new_state,
                    "overwrite_applied": {target_key: overwrite_value},
                    "__overwrite__": True
                }

        # Handle Private State filtering (pass private state between 2 nodes without leaking into OverallState)
        if mode == "private_state":
            private_keys = node_data.get("private_keys", []) or []
            public_keys = node_data.get("public_keys", []) or []
            
            private_data = {k: incoming_updates.get(k) for k in private_keys if k in incoming_updates}
            public_data = {k: incoming_updates.get(k) for k in public_keys if k in incoming_updates} or {
                k: v for k, v in incoming_updates.items() if k not in private_keys
            }

            return {
                "success": True,
                "private_data": private_data,
                "public_state": public_data,
                "combined": {**current_state, **public_data}
            }

        # Default: Process state updates with Reducers & Overwrite checks
        new_state = copy.deepcopy(current_state)
        applied_operations = {}

        for k, val in incoming_updates.items():
            # Check if value itself specifies __overwrite__
            if isinstance(val, dict) and "__overwrite__" in val:
                new_state[k] = val["__overwrite__"]
                applied_operations[k] = "explicit_overwrite"
                continue

            strat = key_strategy.get(k, "auto")

            if strat == "overwrite":
                new_state[k] = val
                applied_operations[k] = "overwrite"
            elif strat == "append" or (strat == "auto" and isinstance(val, list)):
                existing = new_state.get(k, [])
                if not isinstance(existing, list):
                    existing = [existing] if existing is not None else []
                new_list = list(existing)
                if isinstance(val, list):
                    new_list.extend(val)
                else:
                    new_list.append(val)
                new_state[k] = new_list
                applied_operations[k] = "reduced_append"
            elif strat == "sum" or (strat == "auto" and isinstance(val, (int, float)) and isinstance(new_state.get(k), (int, float))):
                new_state[k] = new_state.get(k, 0) + val
                applied_operations[k] = "reduced_sum"
            elif strat == "merge" or (strat == "auto" and isinstance(val, dict) and isinstance(new_state.get(k), dict)):
                merged = dict(new_state.get(k, {}))
                merged.update(val)
                new_state[k] = merged
                applied_operations[k] = "reduced_merge"
            else:
                # Default fallback overwrite
                new_state[k] = val
                applied_operations[k] = "set"

        return {
            "success": True,
            "previous_state": current_state,
            "updated_state": new_state,
            "applied_operations": applied_operations
        }
    except Exception as e:
        return {"error": f"State reducer execution error: {str(e)}"}
