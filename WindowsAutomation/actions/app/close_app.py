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

class CloseAppMixin:
    def close_app(self, title: Optional[str] = None, title_re: Optional[str] = None, process_id: Optional[int] = None, force: bool = False) -> Dict[str, Any]:
        """Close or kill a desktop application."""
        self._ensure_pywinauto()

        if process_id:
            if psutil:
                try:
                    p = psutil.Process(process_id)
                    if force:
                        p.kill()
                    else:
                        p.terminate()
                    return {"success": True, "message": f"Closed application PID {process_id}"}
                except Exception as e:
                    return {"success": False, "error": str(e)}

        top = self._get_window_element(title=title, title_re=title_re)
        if top:
            if force:
                top.close()
            else:
                top.close()
            return {"success": True, "message": "Window close command sent."}

        return {"success": False, "error": "No matching window or process found to close."}

    # ── Window Management ───────────────────────────────────────────────────────

    def _get_window_element(
        self,
        title: Optional[str] = None,
        title_re: Optional[str] = None,
        class_name: Optional[str] = None,
        handle: Optional[int] = None
    ):
        """Find top-level window element matching search criteria using Desktop(backend='uia')."""
        self._ensure_pywinauto()
        desktop = Desktop(backend=self.backend)

        kwargs: Dict[str, Any] = {}
        if handle:
            kwargs["handle"] = handle
        elif title_re:
            kwargs["title_re"] = title_re
        elif title:
            kwargs["title_re"] = f".*{re.escape(title)}.*"
        if class_name:
            kwargs["class_name"] = class_name

        if not kwargs:
            # Return currently active foreground window
            try:
                active_win = desktop.active_window()
                return active_win
            except Exception:
                windows = desktop.windows()
                return windows[0] if windows else None

        windows = desktop.windows(**kwargs)
        if windows:
            return windows[0]
        return None


