from typing import Dict, Any
from .executor import MCPBrowserExecutor

class MCPBrowserActionRegistry:
    @staticmethod
    def execute_action(node_data: Dict[str, Any]) -> Dict[str, Any]:
        node_type = node_data.get("type")
        if node_type == "mcp_browser":
            executor = MCPBrowserExecutor()
            return executor.execute(node_data)
        return {"success": False, "error": f"Unknown MCPBrowser action: {node_type}"}
