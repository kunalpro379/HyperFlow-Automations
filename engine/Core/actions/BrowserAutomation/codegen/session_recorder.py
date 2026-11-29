"""Thread-safe in-memory Playwright session code recorder."""
import threading
from typing import Any, Dict, List
from .action_templates import ActionCodeTemplates
from .script_builder import PlaywrightScriptBuilder


class SessionCodeRecorder:
    """Accumulates executed/recorded actions per session and generates Playwright code on demand."""

    _instance = None
    _lock = threading.Lock()

    def __new__(cls):
        with cls._lock:
            if cls._instance is None:
                cls._instance = super(SessionCodeRecorder, cls).__new__(cls)
                cls._instance._sessions: Dict[str, List[Dict[str, Any]]] = {}
            return cls._instance

    def record_step(self, session_id: str, action_data: Dict[str, Any]) -> str:
        action_type = action_data.get("type") or action_data.get("nodeType") or "browser_click"
        selector = action_data.get("selector") or ""

        with self._lock:
            steps = self._sessions.setdefault(session_id, [])
            # Coalesce consecutive fills on the exact same selector
            if (
                action_type in ("browser_fill", "fill")
                and steps
                and (steps[-1].get("type") or steps[-1].get("nodeType")) == "browser_fill"
                and steps[-1].get("selector") == selector
            ):
                steps[-1] = {**steps[-1], **action_data}
            else:
                steps.append(dict(action_data))

        return ActionCodeTemplates.generate_snippet(action_type, action_data, is_async=True)

    def get_session_steps(self, session_id: str) -> List[Dict[str, Any]]:
        with self._lock:
            return list(self._sessions.get(session_id, []))

    def get_session_script(self, session_id: str, is_async: bool = True) -> str:
        return PlaywrightScriptBuilder.build_full_script(self.get_session_steps(session_id), is_async=is_async)

    def clear_session(self, session_id: str) -> None:
        with self._lock:
            self._sessions.pop(session_id, None)
