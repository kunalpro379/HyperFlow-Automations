import logging

logger = logging.getLogger("WindowsAutomation")

try:
    import pyautogui
except ImportError:
    pyautogui = None

class MouseScrollMixin:
    def mouse_scroll(self, amount: int, x: int = None, y: int = None) -> dict:
        """Scroll the mouse wheel up (positive) or down (negative)."""
        if not pyautogui:
            return {"success": False, "error": "pyautogui is not installed."}
        
        if x is not None and y is not None:
            pyautogui.moveTo(int(x), int(y))
        
        pyautogui.scroll(int(amount))
        return {"success": True, "message": f"Scrolled by {amount} units."}
