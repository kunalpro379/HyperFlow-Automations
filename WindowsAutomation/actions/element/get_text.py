from typing import Dict, Any, Optional
import logging
import re
import time

logger = logging.getLogger("WindowsAutomation")

try:
    import psutil
except ImportError:
    psutil = None

try:
    from pywinauto import Application
except ImportError:
    Application = None

try:
    import pyautogui
except ImportError:
    pyautogui = None

try:
    from PIL import ImageGrab, Image
except ImportError:
    ImageGrab = None
    Image = None

class GetTextMixin:
    def get_text(self, selector: Optional[str] = None, title: Optional[str] = None, title_re: Optional[str] = None) -> Dict[str, Any]:
        """Extract text from a window or specific desktop UI control."""
        self._ensure_pywinauto()

        win = self._get_window_element(title=title, title_re=title_re)
        if not win:
            return {"success": False, "error": "Target window not found."}

        if selector:
            el = self._resolve_element(selector, window_element=win, title=title, title_re=title_re)
            txt = el.window_text()
        else:
            txt = win.window_text()

        return {"success": True, "text": txt, "output": txt}

    def get_element_info(self, selector: str, title: Optional[str] = None, title_re: Optional[str] = None) -> Dict[str, Any]:
        """Get properties and bounding rectangle of a desktop UI control."""
        self._ensure_pywinauto()
        win = self._get_window_element(title=title, title_re=title_re)
        el = self._resolve_element(selector, window_element=win, title=title, title_re=title_re)

        rect = el.rectangle()
        info = {
            "name": el.window_text(),
            "class_name": el.class_name(),
            "control_type": getattr(el, "control_type", lambda: "Unknown")(),
            "auto_id": getattr(el, "auto_id", ""),
            "handle": getattr(el, "handle", None),
            "is_enabled": el.is_enabled(),
            "is_visible": el.is_visible(),
            "rectangle": {"left": rect.left, "top": rect.top, "right": rect.right, "bottom": rect.bottom}
        }
        return {"success": True, "element": info}

    def wait_element(self, selector: str, title: Optional[str] = None, timeout: float = 10.0, state: str = "visible") -> Dict[str, Any]:
        """Wait for a desktop element to appear or become visible."""
        start_t = time.time()
        while time.time() - start_t < timeout:
            try:
                win = self._get_window_element(title=title)
                if win:
                    el = self._resolve_element(selector, window_element=win, title=title)
                    if el and (state != "visible" or el.is_visible()):
                        return {"success": True, "message": f"Element '{selector}' is now {state}."}
            except Exception:
                pass
            time.sleep(0.5)

        return {"success": False, "error": f"Timeout after {timeout}s waiting for element '{selector}'"}


