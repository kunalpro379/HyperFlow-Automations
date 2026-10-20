# Exported Action wrapper for browser_get_title
from ..providers.playwright_provider import execute_playwright

def execute(node_data: dict) -> dict:
    return execute_playwright(node_data)
