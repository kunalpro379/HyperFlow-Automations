"""
LangGraph Action Registry — slim router.
All logic lives in individual sub-action executor files.
"""
from .tool_node.executor import execute as tool_node
from .conditional_router.executor import execute as conditional_router
from .human_approval.executor import execute as human_approval
from .subagent.executor import execute as subagent
from .state_manager.executor import execute as state_manager
from .send_map.executor import execute as send_map
from .checkpoint.executor import execute as checkpoint


class LangGraphActionRegistry:
    @staticmethod
    def execute_action(node_data: dict) -> dict:
        node_type = node_data.get("type")
        routes = {
            "langgraph_tool":    tool_node,
            "langgraph_router":  conditional_router,
            "human":             human_approval,
            "subagent":          subagent,
            "state_manager":     state_manager,
            "send_map":          send_map,
            "checkpoint":        checkpoint,
        }
        fn = routes.get(node_type)
        if not fn:
            return {"error": f"Unknown LangGraph node type: '{node_type}'"}
        try:
            return fn(node_data)
        except Exception as e:
            return {"error": str(e)}
