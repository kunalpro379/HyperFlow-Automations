"""
Agentic Browser Harness Client Adapter
Standalone multi-LLM resolver removed: all reasoning now routes to the single Base HarnessAgent.
"""
import sys
from pathlib import Path

_REPO_ROOT = str(Path(__file__).resolve().parents[5])
if _REPO_ROOT not in sys.path:
    sys.path.insert(0, _REPO_ROOT)

from engine.BrowserAutomation.bridge.harness_client import HarnessAgentClient  # noqa: E402


class LLMResolver:
    """Compatibility wrapper returning the centralized HarnessAgentClient."""

    def resolve(self, payload: dict):
        return HarnessAgentClient(), False
