"""
Browser Automation Action Registry
Routes to specific browser automation providers (Playwright, etc.)
"""
import importlib
from .providers import playwright_provider
from .providers.playwright_provider import execute_playwright, ACTION_MAP

# Derive node types directly from the ACTION_MAP so they never get out of sync
BROWSER_NODE_TYPES = set(ACTION_MAP.keys())


class BrowserAutomationActionRegistry:
    @staticmethod
    def execute_action(node_data: dict) -> dict:
        try:
            importlib.reload(playwright_provider)
        except Exception:
            pass
        return playwright_provider.execute_playwright(node_data)
