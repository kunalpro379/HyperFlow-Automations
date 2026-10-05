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

class FindWindowsMixin:
    def find_windows(self, title: Optional[str] = None, title_re: Optional[str] = None, class_name: Optional[str] = None) -> Dict[str, Any]:
        """List all open desktop windows matching optional title or class name filter."""
        self._ensure_pywinauto()
        desktop = Desktop(backend=self.backend)

        kwargs: Dict[str, Any] = {}
        if title_re:
            kwargs["title_re"] = title_re
        elif title:
            kwargs["title_re"] = f".*{re.escape(title)}.*"
        if class_name:
            kwargs["class_name"] = class_name

        win_list = []
        for win in desktop.windows(**kwargs):
            try:
                txt = win.window_text()
                if txt.strip():
                    rect = win.rectangle()
                    win_list.append({
                        "title": txt,
                        "class_name": win.class_name(),
                        "handle": win.handle,
                        "is_visible": win.is_visible(),
                        "rectangle": {"left": rect.left, "top": rect.top, "right": rect.right, "bottom": rect.bottom}
                    })
            except Exception:
                continue

        return {"success": True, "count": len(win_list), "windows": win_list}


