"""
Base Browser Action
Abstract class providing unified interface, execution lifecycle,
code generation, and selector resolution for all browser actions.
"""
from abc import ABC, abstractmethod
from typing import Dict, Any, Optional
import json
from ..selectors.selector_engine import SelectorEngine
from ..codegen.playwright_generator import PlaywrightCodeGenerator


class BaseBrowserAction(ABC):
    action_type: str = "base_action"
    category: str = "general"
    description: str = "Base browser action"

    def get_metadata(self) -> Dict[str, Any]:
        """Returns structured metadata about this action for UI palettes and APIs."""
        return {
            "type": self.action_type,
            "category": self.category,
            "description": self.description,
            "schema": getattr(self, "schema", {})
        }

    async def resolve_selector(self, page, data: Dict[str, Any], timeout: int = 10000) -> str:
        """
        Resolves the raw selector, testing primary and fallback candidates.
        Returns the confirmed working selector string.
        """
        raw_selector = (data.get("selector") or "").strip()
        candidates = data.get("candidates") or []
        if candidates and isinstance(candidates, list):
            return await SelectorEngine.locate_optimal(page, candidates, timeout=timeout)
        if raw_selector:
            return await SelectorEngine.locate_optimal(page, raw_selector, timeout=timeout)
        return ""

    @staticmethod
    def extract_value(data: Dict[str, Any], key: str = "value") -> Any:
        """
        Safely extracts string or payload value, unpacking nested JSON prompts
        or upstream pipeline context if present.
        """
        raw = data.get(key, "")
        if isinstance(raw, str) and (raw.strip().startswith("{") and raw.strip().endswith("}")):
            try:
                parsed = json.loads(raw)
                if isinstance(parsed, dict):
                    return parsed.get("prompt") or parsed.get("message") or parsed.get("task") or raw
            except Exception:
                pass
        elif isinstance(raw, dict):
            return raw.get("prompt") or raw.get("message") or raw.get("task") or json.dumps(raw)
        return raw

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        """Generates the Playwright code snippet for this specific action."""
        return PlaywrightCodeGenerator.generate_snippet(self.action_type, data, is_async=is_async)

    @abstractmethod
    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        """Executes the action on the given live page."""
        pass
