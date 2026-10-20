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

class DropdownSelectMixin:
    def dropdown_select(self, selector: str, item_text: str, title: Optional[str] = None) -> Dict[str, Any]:
        """Select an item from a desktop dropdown / ComboBox control."""
        win = self._get_window_element(title=title)
        el = self._resolve_element(selector, window_element=win, title=title)

        try:
            el.select(item_text)
        except Exception:
            el.click_input()
            time.sleep(0.3)
            self._ensure_pyautogui()
            pyautogui.write(item_text, interval=0.05)
            pyautogui.press("enter")

        return {"success": True, "message": f"Selected '{item_text}' in dropdown '{selector}'"}

    def check(self, selector: str, state: bool = True, title: Optional[str] = None) -> Dict[str, Any]:
        """Check or uncheck a desktop CheckBox / RadioButton control."""
        win = self._get_window_element(title=title)
        el = self._resolve_element(selector, window_element=win, title=title)

        if state:
            el.check()
        else:
            el.uncheck()

        return {"success": True, "message": f"Set checkbox '{selector}' state to {state}"}

    # ── Mouse & Screen Control ──────────────────────────────────────────────────

    def mouse_move(self, x: int, y: int, duration: float = 0.2) -> Dict[str, Any]:
        """Move mouse cursor to screen coordinates (x, y)."""
        self._ensure_pyautogui()
        pyautogui.moveTo(x, y, duration=duration)
        return {"success": True, "message": f"Mouse moved to ({x}, {y})"}

    def mouse_click(self, x: int, y: int, button: str = "left", clicks: int = 1) -> Dict[str, Any]:
        """Click mouse at screen coordinates (x, y)."""
        self._ensure_pyautogui()
        pyautogui.click(x=x, y=y, clicks=clicks, button=button)
        return {"success": True, "message": f"Mouse clicked ({x}, {y}) button={button} clicks={clicks}"}

    def mouse_drag(self, start_x: int, start_y: int, end_x: int, end_y: int, duration: float = 0.5) -> Dict[str, Any]:
        """Drag mouse from (start_x, start_y) to (end_x, end_y)."""
        self._ensure_pyautogui()
        pyautogui.moveTo(start_x, start_y)
        pyautogui.dragTo(end_x, end_y, duration=duration, button="left")
        return {"success": True, "message": f"Dragged from ({start_x},{start_y}) to ({end_x},{end_y})"}

    def take_screenshot(self, file_path: Optional[str] = None, title: Optional[str] = None) -> Dict[str, Any]:
        """Take a screenshot of full screen or target desktop window."""
        self._ensure_pywinauto()

        img = None
        if title:
            win = self._get_window_element(title=title)
            if win:
                rect = win.rectangle()
                if ImageGrab:
                    img = ImageGrab.grab(bbox=(rect.left, rect.top, rect.right, rect.bottom))

        if not img:
            if ImageGrab:
                img = ImageGrab.grab()
            elif pyautogui:
                img = pyautogui.screenshot()

        if not img:
            return {"success": False, "error": "Pillow / PyAutoGUI screenshot failed."}

        b64_str = ""
        buf = BytesIO()
        img.save(buf, format="PNG")
        b64_str = base64.b64encode(buf.getvalue()).decode("utf-8")

        if file_path:
            os.makedirs(os.path.dirname(os.path.abspath(file_path)), exist_ok=True)
            img.save(file_path)
            return {"success": True, "file_path": file_path, "base64": b64_str, "message": f"Screenshot saved to {file_path}"}

        return {"success": True, "base64": b64_str, "message": "Screenshot captured in memory."}

    # ── Inspection & Tree Hierarchy ──────────────────────────────────────────────

    def inspect_control_tree(self, title: Optional[str] = None, title_re: Optional[str] = None, depth: int = 2) -> Dict[str, Any]:
        """Inspect and return the UI control tree hierarchy for a desktop application window."""
        self._ensure_pywinauto()
        win = self._get_window_element(title=title, title_re=title_re)
        if not win:
            return {"success": False, "error": "Window not found for inspection."}

        def _traverse(elem, current_depth):
            if current_depth > depth:
                return None
            try:
                rect = elem.rectangle()
                node = {
                    "name": elem.window_text(),
                    "class_name": elem.class_name(),
                    "auto_id": getattr(elem, "auto_id", ""),
                    "control_type": getattr(elem, "control_type", lambda: "Control")(),
                    "rectangle": {"left": rect.left, "top": rect.top, "right": rect.right, "bottom": rect.bottom},
                    "children": []
                }
                if current_depth < depth:
                    for child in elem.children():
                        c_node = _traverse(child, current_depth + 1)
                        if c_node:
                            node["children"].append(c_node)
                return node
            except Exception:
                return None

        tree = _traverse(win, 0)
        return {"success": True, "tree": tree}

