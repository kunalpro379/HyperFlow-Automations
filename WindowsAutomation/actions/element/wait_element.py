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

class WaitElementMixin:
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


