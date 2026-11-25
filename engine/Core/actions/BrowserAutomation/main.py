"""
Browser Automation Action Registry
Central entry point routing browser automation tasks to the configured provider (Playwright, etc.).
Exports BROWSER_NODE_TYPES dynamically so new actions are automatically recognized across the engine.
"""
import importlib
import logging
from typing import Dict, Any, Set, List
from .actions.registry import ActionRegistry
from .providers import get_provider, execute_playwright, PlaywrightProvider
from .codegen.playwright_generator import PlaywrightCodeGenerator, SessionCodeRecorder
from .selectors.selector_engine import SelectorEngine

logger = logging.getLogger("BrowserAutomation.Registry")

# Dynamically derive all registered node types directly from ActionRegistry
BROWSER_NODE_TYPES: Set[str] = set(ActionRegistry.get_all_action_types())


class BrowserAutomationActionRegistry:
    """
    Main registry dispatching browser automation execution.
    Supports provider selection (Playwright default, Selenium, etc.) and code generation.
    """

    @classmethod
    def execute_action(cls, node_data: Dict[str, Any]) -> Dict[str, Any]:
        provider_name = node_data.get("provider") or node_data.get("browserProvider") or "playwright"
        provider = get_provider(provider_name)
        return provider.execute(node_data)

    @classmethod
    def get_actions_catalog(cls) -> List[Dict[str, Any]]:
        """Returns structured metadata of all browser automation actions."""
        return ActionRegistry.get_catalog_metadata()

    @classmethod
    def generate_playwright_script(cls, steps: List[Dict[str, Any]], is_async: bool = True) -> str:
        """Generates a complete, ready-to-run Playwright automation script."""
        return PlaywrightCodeGenerator.generate_full_script(steps, is_async=is_async)

    @classmethod
    def get_session_script(cls, session_id: str, is_async: bool = True) -> str:
        """Retrieves cumulative Playwright script recorded for a session."""
        return SessionCodeRecorder().get_session_script(session_id, is_async=is_async)

    @classmethod
    def optimize_selector(cls, element_info: Dict[str, Any]) -> Dict[str, Any]:
        """Generates scored candidate selectors and the top optimized selector for an element."""
        candidates = SelectorEngine.generate_candidates(element_info)
        optimized = SelectorEngine.get_optimized_selector(candidates)
        return {
            "optimized": optimized.to_dict(),
            "candidates": [c.to_dict() for c in candidates]
        }
