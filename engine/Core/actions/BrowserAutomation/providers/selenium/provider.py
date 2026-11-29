"""
Selenium Browser Automation Provider
Modular facade delegating to SeleniumOptionsBuilder, SeleniumSessionManager & SeleniumActionAdapter.
"""
from typing import Any, Dict
from ..base_provider import IBrowserProvider
from .session_manager import SeleniumSessionManager
from .action_adapter import SeleniumActionAdapter


class SeleniumProvider(IBrowserProvider):
    provider_name = "selenium"

    def execute(self, node_data: Dict[str, Any]) -> Dict[str, Any]:
        session_id = node_data.get("sessionId") or "selenium_default"
        node_type = node_data.get("type", "browser_navigate")

        if node_type == "browser_close":
            SeleniumSessionManager.close(session_id)
            return {"success": True, "output": {"closed": session_id}}

        try:
            driver = SeleniumSessionManager.get_or_create(session_id, node_data)
            output = SeleniumActionAdapter.execute_action(driver, node_data)
            if "error" in output:
                return output
            return {"success": True, "output": output}
        except Exception as exc:
            return {"error": f"Selenium action [{node_type}] failed: {exc}"}
        finally:
            if node_data.get("closeSession", False):
                SeleniumSessionManager.close(session_id)

    def close_session(self, session_id: str) -> bool:
        return SeleniumSessionManager.close(session_id)
