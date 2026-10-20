# Exported Action wrapper for browser_key_combination
from ..providers.playwright_provider import execute_playwright

def execute(node_data: dict) -> dict:
    return execute_playwright(node_data)
