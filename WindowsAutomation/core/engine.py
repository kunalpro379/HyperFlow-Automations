"""
DesktopAutomationEngine — Core Pywinauto & PyAutoGUI Windows Desktop Automation Engine.

Supports UIA (UI Automation) and Win32 backends, element resolution by Name, AutomationId,
ControlId, ClassName, ControlType, or screen coordinates, plus window management and mouse/keyboard events.
"""

import os
import sys
import time
import re
import base64
import logging
from io import BytesIO
from typing import Dict, Any, List, Optional, Union

# Set up logging
logging.basicConfig(level=logging.INFO, format="[WindowsAutomation] %(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger("WindowsAutomation")

try:
    import psutil
except ImportError:
    psutil = None

try:
    import pywinauto
    from pywinauto import Application, Desktop
    from pywinauto.controls.uiawrapper import UIAWrapper
    from pywinauto.findwindows import ElementNotFoundError, ElementAmbiguousError
except ImportError:
    pywinauto = None
    Application = None
    Desktop = None
    UIAWrapper = None

try:
    import pyautogui
    pyautogui.FAILSAFE = False
except ImportError:
    pyautogui = None

try:
    from PIL import Image, ImageGrab
except ImportError:
    Image = None
    ImageGrab = None


from ..actions.app.start_app import StartAppMixin
from ..actions.app.connect_app import ConnectAppMixin
from ..actions.app.close_app import CloseAppMixin
from ..actions.window.find_windows import FindWindowsMixin
from ..actions.window.focus_window import FocusWindowMixin
from ..actions.window.resize_window import ResizeWindowMixin
from ..actions.element.click import ClickMixin
from ..actions.element.type_text import TypeTextMixin
from ..actions.element.get_text import GetTextMixin
from ..actions.element.get_element_info import GetElementInfoMixin
from ..actions.element.wait_element import WaitElementMixin
from ..actions.element.dropdown_select import DropdownSelectMixin
from ..actions.element.check import CheckMixin
from ..actions.mouse.mouse_move import MouseMoveMixin
from ..actions.mouse.mouse_click import MouseClickMixin
from ..actions.mouse.mouse_drag import MouseDragMixin
from ..actions.keyboard.send_keys import SendKeysMixin
from ..actions.system.take_screenshot import TakeScreenshotMixin
from ..actions.system.inspect_control_tree import InspectControlTreeMixin
from ..actions.mouse.mouse_scroll import MouseScrollMixin
from ..actions.system.clipboard import ClipboardMixin

class DesktopAutomationEngine(
    StartAppMixin,
    ConnectAppMixin,
    CloseAppMixin,
    FindWindowsMixin,
    FocusWindowMixin,
    ResizeWindowMixin,
    ClickMixin,
    TypeTextMixin,
    GetTextMixin,
    GetElementInfoMixin,
    WaitElementMixin,
    DropdownSelectMixin,
    CheckMixin,
    MouseMoveMixin,
    MouseClickMixin,
    MouseDragMixin,
    SendKeysMixin,
    TakeScreenshotMixin,
    InspectControlTreeMixin,
    MouseScrollMixin,
    ClipboardMixin
):
    """Windows Desktop Application Automation Engine powered by pywinauto and PyAutoGUI."""

    def __init__(self, default_backend: str = "uia"):
        """
        Initialize Desktop Automation Engine.
        backend: 'uia' (recommended for Windows 10/11 WPF, WinUI, Electron) or 'win32' (classic Win32 apps).
        """
        self.backend = default_backend
        self._connected_apps: Dict[str, Any] = {}

    def _ensure_pywinauto(self):
        if not pywinauto:
            raise RuntimeError("pywinauto package is not installed. Run 'pip install pywinauto'.")

    def _ensure_pyautogui(self):
        if not pyautogui:
            raise RuntimeError("pyautogui package is not installed. Run 'pip install pyautogui'.")

    # ── Application Management ──────────────────────────────────────────────────

    def click(
        self,
        selector: str,
        title: Optional[str] = None,
        title_re: Optional[str] = None,
        click_type: str = "click",  # 'click', 'double_click', 'right_click'
        button: str = "left"
    ) -> Dict[str, Any]:
        """Click a UI element or coordinate on the desktop."""
        self._ensure_pywinauto()

        win = self._get_window_element(title=title, title_re=title_re)
        if win:
            try:
                win.set_focus()
            except Exception:
                pass

        el = self._resolve_element(selector, window_element=win, title=title, title_re=title_re)

        if isinstance(el, dict) and el.get("type") == "coordinates":
            x, y = el["x"], el["y"]
            self._ensure_pyautogui()
            if click_type == "double_click":
                pyautogui.doubleClick(x, y, button=button)
            elif click_type == "right_click":
                pyautogui.rightClick(x, y)
            else:
                pyautogui.click(x, y, button=button)
            return {"success": True, "message": f"Clicked coordinates ({x}, {y})"}

        # Element click
        rect = el.rectangle()
        cx, cy = rect.mid_point().x, rect.mid_point().y

        if click_type == "double_click":
            try:
                el.double_click_input()
            except Exception:
                self._ensure_pyautogui()
                pyautogui.doubleClick(cx, cy, button=button)
        elif click_type == "right_click":
            try:
                el.right_click_input()
            except Exception:
                self._ensure_pyautogui()
                pyautogui.rightClick(cx, cy)
        else:
            try:
                el.click_input()
            except Exception:
                self._ensure_pyautogui()
                pyautogui.click(cx, cy, button=button)

        return {"success": True, "message": f"Successfully performed '{click_type}' on '{selector}' (at {cx}, {cy})"}

    def type_text(
        self,
        selector: str,
        text: str,
        title: Optional[str] = None,
        title_re: Optional[str] = None,
        clear_first: bool = False,
        click_first: bool = True
    ) -> Dict[str, Any]:
        """Type text into a desktop edit control or text field."""
        self._ensure_pywinauto()

        win = self._get_window_element(title=title, title_re=title_re)
        el = self._resolve_element(selector, window_element=win, title=title, title_re=title_re)

        if click_first:
            try:
                el.click_input()
            except Exception:
                pass

        if clear_first:
            try:
                el.set_edit_text("")
            except Exception:
                self._ensure_pyautogui()
                pyautogui.hotkey("ctrl", "a")
                pyautogui.press("backspace")

        try:
            el.type_keys(text, with_spaces=True)
        except Exception:
            self._ensure_pyautogui()
            pyautogui.write(text, interval=0.02)

        return {"success": True, "message": f"Typed text into '{selector}'"}

