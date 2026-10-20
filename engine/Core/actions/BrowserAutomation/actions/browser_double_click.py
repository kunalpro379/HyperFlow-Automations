# Exported Action wrapper for browser_double_click
from ..providers.playwright_provider import execute_playwright

def execute(node_data: dict) -> dict:
    return execute_playwright(node_data)
