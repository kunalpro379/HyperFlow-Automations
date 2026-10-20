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

class FocusWindowMixin:
    def focus_window(self, title: Optional[str] = None, title_re: Optional[str] = None, handle: Optional[int] = None) -> Dict[str, Any]:
        """Bring window to foreground and set active focus."""
        win = self._get_window_element(title=title, title_re=title_re, handle=handle)
        if not win:
            return {"success": False, "error": f"Window not found: {title or title_re or handle}"}

        try:
            win.set_focus()
            return {"success": True, "title": win.window_text(), "message": "Window focused."}
        except Exception as e:
            # Fallback win32 set foreground
            try:
                win.restore()
                win.set_focus()
                return {"success": True, "title": win.window_text(), "message": "Window restored and focused."}
            except Exception as ex:
                return {"success": False, "error": f"Focus error: {e} / {ex}"}

    def resize_window(
        self,
        title: Optional[str] = None,
        title_re: Optional[str] = None,
        state: str = "restore",  # 'maximize', 'minimize', 'restore', 'move'
        x: Optional[int] = None,
        y: Optional[int] = None,
        width: Optional[int] = None,
        height: Optional[int] = None
    ) -> Dict[str, Any]:
        """Change window state or position/dimensions."""
        win = self._get_window_element(title=title, title_re=title_re)
        if not win:
            return {"success": False, "error": "Window not found."}

        st = state.lower()
        if st == "maximize":
            win.maximize()
        elif st == "minimize":
            win.minimize()
        elif st == "restore":
            win.restore()
        elif st == "move" and x is not None and y is not None and width is not None and height is not None:
            win.move_window(x, y, width, height)

        return {"success": True, "message": f"Window state changed to '{state}'"}

    # ── Element Resolution ──────────────────────────────────────────────────────

    def _resolve_element(self, selector: str, window_element=None, title: Optional[str] = None, title_re: Optional[str] = None):
        """
        Locate a UI control element inside a window by selector.
        Selector formats supported:
          - "Name:Save" or "Save" -> match title/auto_id/name
          - "AutomationId:txtUsername"
          - "ControlType:Edit -> Name:Username"
          - "ClassName:Edit"
          - "ControlId:1001"
          - "x:100,y:200"
        """
        if not window_element:
            window_element = self._get_window_element(title=title, title_re=title_re)

        if not window_element:
            raise ElementNotFoundError(f"Top window not found for target: {title or title_re or 'Active Window'}")

        # Check for coordinate selector: "x:100,y:200"
        coord_match = re.match(r"^x:\s*(\d+),\s*y:\s*(\d+)$", selector.strip(), re.IGNORECASE)
        if coord_match:
            return {"type": "coordinates", "x": int(coord_match.group(1)), "y": int(coord_match.group(2))}

        # Parse selector string criteria
        criteria: Dict[str, Any] = {}

        if ":" in selector:
            parts = selector.split(":")
            prefix = parts[0].strip().lower()
            val = ":".join(parts[1:]).strip()

            if prefix in ("automation_id", "automationid", "id"):
                criteria["auto_id"] = val
            elif prefix in ("name", "title", "text"):
                criteria["title"] = val
            elif prefix in ("control_type", "type"):
                criteria["control_type"] = val.capitalize()
            elif prefix in ("class_name", "class"):
                criteria["class_name"] = val
            elif prefix in ("control_id", "ctrl_id"):
                criteria["control_id"] = int(val)
            else:
                criteria["title_re"] = f".*{re.escape(selector)}.*"
        else:
            # Default search by title_re or auto_id
            val = selector.strip()
            criteria["title_re"] = f".*{re.escape(val)}.*"

        try:
            ctrl = window_element.child_window(**criteria)
            if ctrl.exists(timeout=2.0):
                return ctrl
        except Exception:
            pass

        # Secondary search using regex auto_id / title
        try:
            val = selector.split(":")[-1].strip()
            ctrl = window_element.child_window(auto_id=val)
            if ctrl.exists(timeout=1.5):
                return ctrl
        except Exception:
            pass

        # Fallback to finding descendants
        descendants = window_element.descendants()
        target_clean = selector.split(":")[-1].strip().lower()

        for d in descendants:
            try:
                name = (d.window_text() or "").lower()
                auto_id = (getattr(d, "auto_id", None) or "").lower()
                if target_clean and (target_clean == name or target_clean in name or target_clean == auto_id):
                    return d
            except Exception:
                continue

        raise ElementNotFoundError(f"Desktop UI element not found: '{selector}' in window '{window_element.window_text()}'")

    # ── Actions: Click, Type, Get Text, Hotkeys ─────────────────────────────────


