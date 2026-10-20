"""
Tools Action Registry — slim router.
All logic lives in individual sub-action executor files.
"""
from .http_request.executor import execute as http_request
from .sql_database.executor import execute as sql_database
from .file_operations.executor import execute as file_operations


class ToolsActionRegistry:
    @staticmethod
    def execute_action(node_data: dict) -> dict:
        node_type = node_data.get("type")
        routes = {
            "http":      http_request,
            "database":  sql_database,
            "readfile":  file_operations,
        }
        fn = routes.get(node_type)
        if not fn:
            return {"error": f"Unknown Tool node type: '{node_type}'"}
        try:
            return fn(node_data)
        except Exception as e:
            return {"error": str(e)}
