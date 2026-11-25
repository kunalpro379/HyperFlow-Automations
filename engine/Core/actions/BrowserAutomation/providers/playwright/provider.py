"""
Playwright Browser Automation Provider — Modular v4
Executes actions via ActionRegistry and generates Playwright Python code in real-time.
Maintains persistent real Chrome sessions with automatic tab routing and AI self-recovery.
"""
import logging
from typing import Dict, Any
from ..base_provider import IBrowserProvider
from .session_manager import run_on_session, close_session
from ...actions.registry import ActionRegistry
from ...codegen.playwright_generator import SessionCodeRecorder, PlaywrightCodeGenerator
from ...selectors.selector_engine import SelectorEngine

logger = logging.getLogger("BrowserAutomation.Providers.Playwright")

recorder = SessionCodeRecorder()


def _get_opts(data: dict) -> dict:
    """Extract session options from node data."""
    return {
        "_channel": data.get("channel") or data.get("browserChannel", "chrome"),
        "_user_data_dir": data.get("userDataDir") or data.get("profileDir", ""),
        "_headless": data.get("headless", None),
    }


class PlaywrightProvider(IBrowserProvider):
    provider_name = "playwright"

    def execute(self, node_data: Dict[str, Any]) -> Dict[str, Any]:
        node_type = node_data.get("type", "browser_click")
        session_id = node_data.get("sessionId") or "global_session"

        # Check special session closure
        if node_type == "browser_close":
            close_session(session_id)
            recorder.clear_session(session_id)
            return {
                "success": True,
                "output": {"closed": session_id},
                "code_snippet": "# Close session\nawait page.close()\nawait context.close()",
                "session_script": ""
            }

        # Resolve action instance from ActionRegistry
        action_instance = ActionRegistry.get_action(node_type)
        if not action_instance:
            logger.error(f"Unknown browser action requested: '{node_type}'")
            return {"error": f"Unknown browser action: '{node_type}'"}

        opts = _get_opts(node_data)

        # Generate the Playwright code snippet for this action
        code_snippet = action_instance.generate_code(node_data, is_async=True)
        recorder.record_step(session_id, node_data)

        try:
            logger.info(f"Executing '{node_type}' on session '{session_id}'")

            async def _action_coro(page, data):
                return await action_instance.execute(page, data)

            result = run_on_session(session_id, _action_coro, node_data, **opts)
            logger.info(f"Action '{node_type}' completed successfully.")

            # Attach generated code snippet and full cumulative session script
            cumulative_script = recorder.get_session_script(session_id, is_async=True)

            # If result is dict, enrich it with code metadata
            if isinstance(result, dict):
                result["code_snippet"] = code_snippet
                result["session_script"] = cumulative_script

            return {
                "success": True,
                "output": result,
                "code_snippet": code_snippet,
                "session_script": cumulative_script
            }

        except Exception as e:
            err_repr = repr(e)
            logger.error(f"Action '{node_type}' failed: {err_repr}")

            # AI In-Place Auto-Recovery
            is_recovery_enabled = node_data.get("aiRecovery", True)
            if is_recovery_enabled:
                logger.info(f"Attempting in-place recovery on active tab for session '{session_id}'...")
                try:
                    from .in_place_recovery import InPlaceRecoveryEngine

                    recovery_engine = InPlaceRecoveryEngine()

                    async def _recover_coro(page, data):
                        return await recovery_engine.execute_recovery(page, data, err_repr)

                    recovery_res = run_on_session(session_id, _recover_coro, node_data, **opts)
                    if recovery_res and recovery_res.get("success"):
                        logger.info("In-place self-recovery succeeded!")
                        recovered_output = recovery_res.get("output")
                        return {
                            "success": True,
                            "output": recovered_output,
                            "recovered": True,
                            "code_snippet": code_snippet,
                            "session_script": recorder.get_session_script(session_id)
                        }
                except Exception as rec_err:
                    logger.warning(f"In-place recovery error: {rec_err}")

            return {
                "error": f"Browser action [{node_type}] failed: {err_repr}",
                "code_snippet": code_snippet
            }

    def close_session(self, session_id: str) -> bool:
        close_session(session_id)
        recorder.clear_session(session_id)
        return True


# ── Global Provider Instance & Backward Compatibility ─────────────────────────

_playwright_provider = PlaywrightProvider()

def execute_playwright(node_data: dict) -> dict:
    return _playwright_provider.execute(node_data)

ACTION_MAP = {act_type: True for act_type in ActionRegistry.get_all_action_types()}
