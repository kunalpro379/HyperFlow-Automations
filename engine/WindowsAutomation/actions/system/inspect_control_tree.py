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

class InspectControlTreeMixin:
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

