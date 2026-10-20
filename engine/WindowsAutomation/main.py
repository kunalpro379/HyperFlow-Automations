"""
Windows Automation Action Registry & Execution Interface
Directly compatible with the Workflow Backend engine.
"""

from typing import Dict, Any
from .core.engine import DesktopAutomationEngine

# Single engine instance
engine = DesktopAutomationEngine(default_backend="uia")

# Node types supported by this provider
WINDOWS_NODE_TYPES = {
    "win_start_app",
    "win_connect_app",
    "win_close_app",
    "win_find_window",
    "win_focus_window",
    "win_resize_window",
    "win_click",
    "win_double_click",
    "win_right_click",
    "win_type_text",
    "win_send_keys",
    "win_get_text",
    "win_get_element_info",
    "win_wait_element",
    "win_dropdown_select",
    "win_check",
    "win_mouse_move",
    "win_mouse_click",
    "win_mouse_drag",
    "win_mouse_scroll",
    "win_screenshot",
    "win_get_clipboard",
    "win_set_clipboard"
}


def execute_windows_action(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Execute a Windows desktop automation node payload."""
    node_type = payload.get("type", payload.get("action", ""))

    try:
        if node_type == "win_start_app":
            return engine.start_app(
                app_path=payload.get("app_path", payload.get("path", "")),
                args=payload.get("args", ""),
                work_dir=payload.get("work_dir")
            )

        elif node_type == "win_connect_app":
            return engine.connect_app(
                title=payload.get("title"),
                title_re=payload.get("title_re"),
                handle=payload.get("handle"),
                process_id=payload.get("process_id")
            )

        elif node_type == "win_close_app":
            return engine.close_app(
                title=payload.get("title"),
                process_id=payload.get("process_id"),
                force=payload.get("force", False)
            )

        elif node_type == "win_focus_window":
            return engine.focus_window(
                title=payload.get("title"),
                title_re=payload.get("title_re"),
                handle=payload.get("handle")
            )

        elif node_type == "win_resize_window":
            return engine.resize_window(
                title=payload.get("title"),
                state=payload.get("state", "restore"),
                x=payload.get("x"), y=payload.get("y"),
                width=payload.get("width"), height=payload.get("height")
            )

        elif node_type in ("win_click", "win_double_click", "win_right_click"):
            click_map = {
                "win_click": "click",
                "win_double_click": "double_click",
                "win_right_click": "right_click"
            }
            return engine.click(
                selector=payload.get("selector", payload.get("target", "")),
                title=payload.get("title"),
                click_type=click_map[node_type],
                button=payload.get("button", "left")
            )

        elif node_type == "win_type_text":
            return engine.type_text(
                selector=payload.get("selector", payload.get("target", "")),
                text=payload.get("text", payload.get("value", "")),
                title=payload.get("title"),
                clear_first=payload.get("clear_first", False)
            )

        elif node_type == "win_send_keys":
            return engine.send_keys(
                keys=payload.get("keys", payload.get("hotkey", "")),
                title=payload.get("title")
            )

        elif node_type == "win_get_text":
            res = engine.get_text(
                selector=payload.get("selector"),
                title=payload.get("title")
            )
            return {"success": True, "output": res.get("text", "")}

        elif node_type == "win_get_element_info":
            return engine.get_element_info(
                selector=payload.get("selector", ""),
                title=payload.get("title")
            )

        elif node_type == "win_wait_element":
            return engine.wait_element(
                selector=payload.get("selector", ""),
                title=payload.get("title"),
                timeout=float(payload.get("timeout", 10.0))
            )

        elif node_type == "win_dropdown_select":
            return engine.dropdown_select(
                selector=payload.get("selector", ""),
                item_text=payload.get("item_text", ""),
                title=payload.get("title")
            )

        elif node_type == "win_check":
            return engine.check(
                selector=payload.get("selector", ""),
                state=payload.get("state", True),
                title=payload.get("title")
            )

        elif node_type == "win_mouse_move":
            return engine.mouse_move(x=int(payload.get("x", 0)), y=int(payload.get("y", 0)))

        elif node_type == "win_mouse_click":
            return engine.mouse_click(
                x=int(payload.get("x", 0)), y=int(payload.get("y", 0)),
                button=payload.get("button", "left"),
                clicks=int(payload.get("clicks", 1))
            )

        elif node_type == "win_mouse_drag":
            return engine.mouse_drag(
                start_x=int(payload.get("start_x", 0)), start_y=int(payload.get("start_y", 0)),
                end_x=int(payload.get("end_x", 0)), end_y=int(payload.get("end_y", 0))
            )

        elif node_type == "win_mouse_scroll":
            return engine.mouse_scroll(
                amount=int(payload.get("amount", payload.get("clicks", 0))),
                x=payload.get("x"), y=payload.get("y")
            )

        elif node_type == "win_get_clipboard":
            return engine.get_clipboard()

        elif node_type == "win_set_clipboard":
            return engine.set_clipboard(text=payload.get("text", payload.get("value", "")))

        elif node_type == "win_screenshot":
            return engine.take_screenshot(
                file_path=payload.get("file_path"),
                title=payload.get("title")
            )

        else:
            return {"success": False, "error": f"Unsupported Windows Desktop Action: '{node_type}'"}

    except Exception as err:
        return {"success": False, "error": f"Execution error in {node_type}: {str(err)}"}


class WindowsAutomationActionRegistry:
    @staticmethod
    def execute_action(node_data: dict) -> dict:
        return execute_windows_action(node_data)
