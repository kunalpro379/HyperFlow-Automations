"""Persistent Selenium WebDriver session manager."""
import threading
from typing import Any, Dict
from .options_builder import SeleniumOptionsBuilder


class SeleniumSessionManager:
    """Maintains persistent WebDriver instances keyed by sessionId."""

    _drivers: Dict[str, Any] = {}
    _lock = threading.Lock()

    @classmethod
    def get_or_create(cls, session_id: str, node_data: Dict[str, Any]):
        from selenium import webdriver

        with cls._lock:
            drv = cls._drivers.get(session_id)
            if drv is not None:
                try:
                    _ = drv.current_url
                    return drv
                except Exception:
                    cls._drivers.pop(session_id, None)

            options = SeleniumOptionsBuilder.build(node_data)
            drv = webdriver.Chrome(options=options)
            cls._drivers[session_id] = drv
            return drv

    @classmethod
    def close(cls, session_id: str) -> bool:
        with cls._lock:
            drv = cls._drivers.pop(session_id, None)
            if drv is not None:
                try:
                    drv.quit()
                except Exception:
                    pass
                return True
        return False
