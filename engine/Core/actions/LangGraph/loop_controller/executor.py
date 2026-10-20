"""
LangGraph Loop Controller & Recursion Guard Executor.
Implements:
- Loop cycle counting & evaluation against recursion limits (recursion_limit)
- Conditional termination check (length, keyword, boolean flag, custom threshold)
- Prevents infinite loops by raising GraphRecursionError simulation or gracefully returning last state
"""
from typing import Any, Dict, List, Optional


def execute(node_data: Dict[str, Any]) -> Dict[str, Any]:
    try:
        current_state = node_data.get("current_state", {}) or {}
        loop_counter_key = node_data.get("loop_counter_key", "_loop_iteration")
        recursion_limit = int(node_data.get("recursion_limit", 10))
        return_on_limit = node_data.get("return_on_limit", True)  # If False, error like GraphRecursionError
        
        loop_target_node = node_data.get("loop_target_node", "llm_call")
        exit_node = node_data.get("exit_node", "END")

        termination_type = node_data.get("termination_type", "condition")
        # 'condition' | 'length_threshold' | 'score_threshold'

        current_iteration = int(current_state.get(loop_counter_key, 0)) + 1

        # Check recursion limit first
        if current_iteration > recursion_limit:
            if not return_on_limit:
                return {
                    "error": f"GraphRecursionError: Recursion limit of {recursion_limit} reached without hitting termination condition."
                }
            return {
                "success": True,
                "action": "halt_recursion_limit",
                "next_node": exit_node,
                "current_iteration": current_iteration,
                "recursion_limit": recursion_limit,
                "warning": f"Recursion limit reached ({recursion_limit}). Halting loop gracefully and returning current state.",
                "final_state": current_state
            }

        # Check termination condition
        terminate = False
        reason = ""

        if termination_type == "length_threshold":
            check_key = node_data.get("check_key", "messages")
            max_len = int(node_data.get("threshold", 10))
            val = current_state.get(check_key, [])
            curr_len = len(val) if isinstance(val, (list, dict, str)) else 0
            if curr_len >= max_len:
                terminate = True
                reason = f"Key '{check_key}' reached length {curr_len} (limit: {max_len})"

        elif termination_type == "score_threshold":
            score_key = node_data.get("check_key", "score")
            min_score = float(node_data.get("threshold", 8.0))
            curr_score = float(current_state.get(score_key, 0))
            if curr_score >= min_score:
                terminate = True
                reason = f"Score {curr_score} reached target {min_score}"

        elif termination_type == "condition":
            # Check boolean condition in state or node_data
            flag_key = node_data.get("condition_key", "is_complete")
            if bool(current_state.get(flag_key, False)):
                terminate = True
                reason = f"Condition flag '{flag_key}' evaluated to True"

        # Update state counter
        updated_state = dict(current_state)
        updated_state[loop_counter_key] = current_iteration

        if terminate:
            return {
                "success": True,
                "action": "terminate",
                "next_node": exit_node,
                "iteration": current_iteration,
                "termination_reason": reason,
                "updated_state": updated_state
            }
        else:
            return {
                "success": True,
                "action": "continue_loop",
                "next_node": loop_target_node,
                "iteration": current_iteration,
                "recursion_limit": recursion_limit,
                "updated_state": updated_state
            }
    except Exception as e:
        return {"error": f"Loop controller failed: {str(e)}"}
