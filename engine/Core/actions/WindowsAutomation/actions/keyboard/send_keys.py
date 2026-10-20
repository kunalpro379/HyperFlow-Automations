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

class SendKeysMixin:
    def send_keys(self, keys: str, title: Optional[str] = None, title_re: Optional[str] = None) -> Dict[str, Any]:
        """Send keyboard hotkeys or key combinations (e.g. '{ENTER}', '^s', '%{F4}', 'ctrl+c')."""
        self._ensure_pywinauto()

        win = self._get_window_element(title=title, title_re=title_re)
        if win:
            try:
                win.set_focus()
            except Exception:
                pass

        if "+" in keys and not keys.startswith("{"):
            # PyAutoGUI format e.g. "ctrl+s", "alt+f4"
            parts = [p.strip().lower() for p in keys.split("+")]
            self._ensure_pyautogui()
            pyautogui.hotkey(*parts)
        else:
            # Pywinauto format e.g. "^s", "{ENTER}"
            pywinauto.keyboard.send_keys(keys, with_spaces=True)

        return {"success": True, "message": f"Sent keys '{keys}'"}


