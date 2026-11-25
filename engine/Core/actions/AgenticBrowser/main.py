"""
Agentic Browser Action Registry
Routes autonomous browsing node types (browser_use, agentic_browser, autonomous_browse)
to the AgenticBrowserExecutor backed by browser-use + dynamic LLM providers.
"""
import logging
from typing import Any, Dict, Set

from .executor.agent_executor import AgenticBrowserExecutor

logger = logging.getLogger("AgenticBrowser")

AGENTIC_NODE_TYPES: Set[str] = {
    "browser_use",
    "agentic_browser",
    "autonomous_browse",
}

executor = AgenticBrowserExecutor()


class AgenticBrowserActionRegistry:
    @staticmethod
    def execute_action(node_data: Dict[str, Any]) -> Dict[str, Any]:
        node_type = node_data.get("type", "browser_use")
        try:
            if node_type in AGENTIC_NODE_TYPES:
                return executor.execute(node_data)
            return {"success": False, "error": f"Unknown AgenticBrowser action: {node_type}"}
        except Exception as e:
            logger.error(f"Error in {node_type}: {str(e)}", exc_info=True)
            return {"success": False, "error": f"Execution error in {node_type}: {str(e)}"}
