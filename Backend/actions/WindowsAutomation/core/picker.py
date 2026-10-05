"""
DesktopElementPicker — Interactive Windows UI Automation Element Picker & Inspector.

Highlights Windows application UI elements under the mouse cursor in real time
with a transparent red overlay box. When clicked (or Enter pressed), it captures
the element's AutomationId, Name, ControlType, ClassName, and selector, then sends
it to the server or callback.
"""

import sys
import time
import json
import logging
import threading
import ctypes
from typing import Optional, Dict, Any, Callable

logger = logging.getLogger("WindowsAutomation.Picker")

try:
    import pywinauto
    from pywinauto import Desktop
    from pywinauto.controls.uiawrapper import UIAWrapper
except ImportError:
    pywinauto = None

try:
    import requests
except ImportError:
    requests = None

# Win32 APIs for cursor and window handle tracking
try:
    user32 = ctypes.windll.user32
    user32.SetProcessDPIAware()  # High DPI awareness
except Exception:
    user32 = None


class POINT(ctypes.Structure):
    _fields_ = [("x", ctypes.c_long), ("y", ctypes.c_long)]


class DesktopElementPicker:
    """Real-time Desktop Element Picker with Tkinter bounding rectangle visualizer overlay."""

    def __init__(self, server_url: str = "http://localhost:3000", callback: Optional[Callable[[Dict[str, Any]], None]] = None):
        self.server_url = server_url
        self.callback = callback
        self.running = False
        self.overlay_root = None
        self._last_rect = None
        self._picked_data = None

    def _get_cursor_position(self):
        pt = POINT()
        if user32 and user32.GetCursorPos(ctypes.byref(pt)):
            return pt.x, pt.y
        return 0, 0

    def inspect_element_at_cursor(self) -> Optional[Dict[str, Any]]:
        """Find the finest Windows UI Automation control element under current cursor position."""
        if not pywinauto:
            return None

        x, y = self._get_cursor_position()
        try:
            desktop = Desktop(backend="uia")
            # Get element directly at screen coordinates (x, y)
            elem = desktop.from_point(x, y)
            if not elem:
                return None

            rect = elem.rectangle()
            name = elem.window_text().strip()
            auto_id = getattr(elem, "auto_id", "").strip()
            class_name = elem.class_name().strip()
            control_type = getattr(elem, "control_type", lambda: "Control")()

            control_id = getattr(elem, "control_id", None)
            if callable(control_id):
                try: control_id = control_id()
                except: control_id = None

            # Construct optimal, stable selector
            def is_stable(s):
                if not s: return False
                s = str(s)
                # reject purely numerical strings that look like handles or random runtime ids
                if s.isdigit() and len(s) > 6: return False
                # reject guid-like
                import re
                if re.match(r'^[0-9a-fA-F]{8}-', s): return False
                return True

            if auto_id and is_stable(auto_id):
                selector = f"AutomationId:{auto_id}"
            elif name and is_stable(name) and len(name) < 60:
                selector = f"Name:{name}"
            elif control_id and control_id > 0:
                selector = f"ControlId:{control_id}"
            elif class_name and is_stable(class_name):
                selector = f"ClassName:{class_name}"
            else:
                selector = f"x:{rect.mid_point().x},y:{rect.mid_point().y}"

            label = name or auto_id or control_type or "Desktop Element"

            return {
                "selector": selector,
                "label": label,
                "name": name,
                "auto_id": auto_id,
                "class_name": class_name,
                "control_type": control_type,
                "x": rect.mid_point().x,
                "y": rect.mid_point().y,
                "rectangle": {
                    "left": rect.left,
                    "top": rect.top,
                    "right": rect.right,
                    "bottom": rect.bottom,
                    "width": rect.width(),
                    "height": rect.height()
                }
            }
        except Exception as e:
            return None

    def start_picker(self, timeout_sec: int = 60) -> Optional[Dict[str, Any]]:
        """Start interactive screen overlay picker. Returns picked element info dict or None."""
        import tkinter as tk

        self.running = True
        self._picked_data = None

        logger.info("[Picker] Starting Windows Desktop Element Picker overlay...")

        root = tk.Tk()
        self.overlay_root = root
        root.title("Desktop Element Picker")
        root.attributes("-topmost", True)
        root.attributes("-alpha", 0.35)
        root.configure(bg="red")
        root.overrideredirect(True)

        # Label widget showing info
        info_label = tk.Label(root, text="[Picker Active] Move mouse to highlight element — Left Click or ENTER to pick (ESC to cancel)", bg="#111827", fg="#ffffff", font=("Segoe UI", 9, "bold"), padx=4, pady=4)
        info_label.pack(fill="x")

        def _update_overlay():
            if not self.running:
                return

            info = self.inspect_element_at_cursor()
            if info and "rectangle" in info:
                r = info["rectangle"]
                w = max(r["width"], 20)
                h = max(r["height"], 20)

                # Update overlay geometry to wrap highlighted element
                root.geometry(f"{w}x{h}+{r['left']}+{r['top']}")
                info_label.config(text=f" <{info['control_type']}> {info['label']} [{info['selector']}] ")
                self._last_picked = info

            root.after(80, _update_overlay)

        def _on_click(event):
            if hasattr(self, "_last_picked") and self._last_picked:
                self._picked_data = self._last_picked
                self.stop_picker()

        def _on_key(event):
            if event.keysym in ("Return", "space"):
                if hasattr(self, "_last_picked") and self._last_picked:
                    self._picked_data = self._last_picked
                    self.stop_picker()
            elif event.keysym == "Escape":
                self.stop_picker()

        root.bind("<Button-1>", _on_click)
        root.bind("<Key>", _on_key)

        root.after(100, _update_overlay)

        # Timeout thread
        def _timeout_watcher():
            t0 = time.time()
            while self.running:
                if time.time() - t0 > timeout_sec:
                    self.stop_picker()
                    break
                time.sleep(0.5)

        threading.Thread(target=_timeout_watcher, daemon=True).start()

        root.mainloop()

        if self._picked_data:
            logger.info(f"[Picker] Picked desktop element: {self._picked_data['selector']}")

            # Post to server if available
            if self.server_url and requests:
                try:
                    payload = {
                        "selector": self._picked_data["selector"],
                        "label": self._picked_data["label"],
                        "tagName": self._picked_data["control_type"],
                        "nodeId": None
                    }
                    requests.post(f"{self.server_url}/api/element-picker", json=payload, timeout=3)
                    logger.info(f"[Picker] Selector sent to server at {self.server_url}")
                except Exception as ex:
                    logger.warning(f"[Picker] Failed to send to server: {ex}")

            if self.callback:
                self.callback(self._picked_data)

        return self._picked_data

    def stop_picker(self):
        self.running = False
        if self.overlay_root:
            try:
                self.overlay_root.destroy()
            except Exception:
                pass
            self.overlay_root = None


def launch_picker_cli():
    print("[WindowsAutomation] Launching Desktop Element Picker...")
    picker = DesktopElementPicker()
    result = picker.start_picker()
    if result:
        print("\n=== Picked Element ===")
        print(json.dumps(result, indent=2))
    else:
        print("\nPicker cancelled or timed out.")


if __name__ == "__main__":
    launch_picker_cli()
