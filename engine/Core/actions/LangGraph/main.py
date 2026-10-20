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
from .prompt_chain.executor import execute as prompt_chain
from .parallel_builder.executor import execute as parallel_builder
from .orchestrator_worker.executor import execute as orchestrator_worker
from .evaluator_optimizer.executor import execute as evaluator_optimizer
from .store.executor import execute as langgraph_store
from .fault_tolerance.executor import execute as fault_tolerance
from .reducer_overwrite.executor import execute as reducer_overwrite
from .command_node.executor import execute as command_node
from .loop_controller.executor import execute as loop_controller
from .mermaid_visualizer.executor import execute as mermaid_visualizer


class LangGraphActionRegistry:
    @staticmethod
    def execute_action(node_data: dict) -> dict:
        node_type = node_data.get("type")
        routes = {
            "langgraph_tool":        tool_node,
            "langgraph_router":      conditional_router,
            "human":                 human_approval,
            "subagent":              subagent,
            "state_manager":         state_manager,
            "send_map":              send_map,
            "checkpoint":            checkpoint,
            "prompt_chain":          prompt_chain,
            "parallel_builder":      parallel_builder,
            "orchestrator_worker":   orchestrator_worker,
            "evaluator_optimizer":   evaluator_optimizer,
            "langgraph_store":       langgraph_store,
            "store":                 langgraph_store,
            "fault_tolerance":       fault_tolerance,
            "reducer_overwrite":     reducer_overwrite,
            "command_node":          command_node,
            "loop_controller":       loop_controller,
            "mermaid_visualizer":    mermaid_visualizer,
        }
        fn = routes.get(node_type)
        if not fn:
            return {"error": f"Unknown LangGraph node type: '{node_type}'"}
        try:
            return fn(node_data)
        except Exception as e:
            return {"error": str(e)}
