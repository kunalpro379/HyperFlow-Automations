"""
Windows Automation Worker Service (FastAPI / HTTP Server)
Runs desktop automation actions and activates the Desktop Element Inspector.
Listening on http://localhost:8002
"""

import os
import sys
import threading
import logging
from typing import Dict, Any, Optional

try:
    from fastapi import FastAPI, HTTPException, BackgroundTasks
    from fastapi.middleware.cors import CORSMiddleware
    import uvicorn
except ImportError:
    FastAPI = None
    uvicorn = None

from .engine import DesktopAutomationEngine
from .picker import DesktopElementPicker

logging.basicConfig(level=logging.INFO, format="[WinWorker] %(asctime)s - %(message)s")
logger = logging.getLogger("WinWorker")

engine = DesktopAutomationEngine(default_backend="uia")

if FastAPI:
    app = FastAPI(title="Windows Automation Worker", version="1.0.0")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/health")
    def health():
        return {"status": "ok", "service": "Windows Automation Worker", "backend": engine.backend}

    @app.get("/api/windows")
    def list_windows(title: Optional[str] = None):
        return engine.find_windows(title=title)

    @app.get("/api/inspect")
    def inspect_tree(title: Optional[str] = None, depth: int = 2):
        return engine.inspect_control_tree(title=title, depth=depth)

    @app.post("/api/activate-picker")
    def activate_picker(background_tasks: BackgroundTasks):
        """Trigger interactive desktop element picker overlay."""
        def _run_picker():
            picker = DesktopElementPicker(server_url="http://localhost:3000")
            picker.start_picker(timeout_sec=60)

        background_tasks.add_task(_run_picker)
        return {"success": True, "message": "Desktop element picker overlay activated."}

    @app.post("/api/execute")
    def execute_action(payload: Dict[str, Any]):
        """Execute a desktop automation action payload."""
        action_type = payload.get("type", payload.get("action", ""))
        logger.info(f"Executing desktop action: '{action_type}'")

        try:
            # Route to engine actions
            if action_type in ("win_start_app", "start_app"):
                return engine.start_app(
                    app_path=payload.get("app_path", payload.get("path", "")),
                    args=payload.get("args", ""),
                    work_dir=payload.get("work_dir")
                )

            elif action_type in ("win_connect_app", "connect_app"):
                return engine.connect_app(
                    title=payload.get("title"),
                    title_re=payload.get("title_re"),
                    handle=payload.get("handle"),
                    process_id=payload.get("process_id")
                )

            elif action_type in ("win_close_app", "close_app"):
                return engine.close_app(
                    title=payload.get("title"),
                    process_id=payload.get("process_id"),
                    force=payload.get("force", False)
                )

            elif action_type in ("win_focus_window", "focus_window"):
                return engine.focus_window(
                    title=payload.get("title"),
                    title_re=payload.get("title_re"),
                    handle=payload.get("handle")
                )

            elif action_type in ("win_resize_window", "resize_window"):
                return engine.resize_window(
                    title=payload.get("title"),
                    state=payload.get("state", "restore"),
                    x=payload.get("x"), y=payload.get("y"),
                    width=payload.get("width"), height=payload.get("height")
                )

            elif action_type in ("win_click", "click"):
                return engine.click(
                    selector=payload.get("selector", payload.get("target", "")),
                    title=payload.get("title"),
                    click_type=payload.get("click_type", "click"),
                    button=payload.get("button", "left")
                )

            elif action_type in ("win_type_text", "type_text"):
                return engine.type_text(
                    selector=payload.get("selector", payload.get("target", "")),
                    text=payload.get("text", payload.get("value", "")),
                    title=payload.get("title"),
                    clear_first=payload.get("clear_first", False)
                )

            elif action_type in ("win_send_keys", "send_keys"):
                return engine.send_keys(
                    keys=payload.get("keys", payload.get("hotkey", "")),
                    title=payload.get("title")
                )

            elif action_type in ("win_get_text", "get_text"):
                return engine.get_text(
                    selector=payload.get("selector"),
                    title=payload.get("title")
                )

            elif action_type in ("win_get_element_info", "get_info"):
                return engine.get_element_info(
                    selector=payload.get("selector", ""),
                    title=payload.get("title")
                )

            elif action_type in ("win_wait_element", "wait_element"):
                return engine.wait_element(
                    selector=payload.get("selector", ""),
                    title=payload.get("title"),
                    timeout=payload.get("timeout", 10.0)
                )

            elif action_type in ("win_mouse_move", "mouse_move"):
                return engine.mouse_move(x=payload.get("x", 0), y=payload.get("y", 0))

            elif action_type in ("win_mouse_click", "mouse_click"):
                return engine.mouse_click(
                    x=payload.get("x", 0), y=payload.get("y", 0),
                    button=payload.get("button", "left"),
                    clicks=payload.get("clicks", 1)
                )

            elif action_type in ("win_mouse_drag", "mouse_drag"):
                return engine.mouse_drag(
                    start_x=payload.get("start_x", 0), start_y=payload.get("start_y", 0),
                    end_x=payload.get("end_x", 0), end_y=payload.get("end_y", 0)
                )

            elif action_type in ("win_screenshot", "screenshot"):
                return engine.take_screenshot(
                    file_path=payload.get("file_path"),
                    title=payload.get("title")
                )

            else:
                raise HTTPException(status_code=400, detail=f"Unknown desktop action type: '{action_type}'")

        except Exception as e:
            logger.error(f"Action execution error: {e}", exc_info=True)
            return {"success": False, "error": str(e)}


def start_worker_server(port: int = 8002):
    if not FastAPI or not uvicorn:
        print("[WinWorker] FastAPI / Uvicorn not installed. Please install fastapi uvicorn.")
        sys.exit(1)

    print(f"\n🚀 Windows Automation Worker Server running on http://localhost:{port}")
    print(f"🎯 Desktop Picker Endpoint: POST http://localhost:{port}/api/activate-picker")
    print(f"⚡ Execute Endpoint:        POST http://localhost:{port}/api/execute\n")

    uvicorn.run(app, host="0.0.0.0", port=port)


if __name__ == "__main__":
    start_worker_server()
