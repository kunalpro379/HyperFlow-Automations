import logging
from typing import Dict, Any
from .executor import AgenticBrowserExecutor

logger = logging.getLogger("AgenticBrowser")
executor = AgenticBrowserExecutor()

class AgenticBrowserActionRegistry:
    @staticmethod
    def execute_action(node_data: Dict[str, Any]) -> Dict[str, Any]:
        node_type = node_data.get("type")
        
        try:
            if node_type == "browser_use":
                return executor.execute(node_data)
            else:
                return {"success": False, "error": f"Unknown AgenticBrowser action: {node_type}"}
        except Exception as e:
            logger.error(f"Error in {node_type}: {str(e)}", exc_info=True)
            return {"success": False, "error": f"Execution error in {node_type}: {str(e)}"}
