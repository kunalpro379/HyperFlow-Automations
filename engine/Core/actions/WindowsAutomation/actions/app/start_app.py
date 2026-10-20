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
    from pywinauto import Application, Desktop
except ImportError:
    Application = None
    Desktop = None

try:
    import pyautogui
except ImportError:
    pyautogui = None

try:
    from PIL import ImageGrab, Image
except ImportError:
    ImageGrab = None
    Image = None

class StartAppMixin:
    def start_app(self, app_path: str, args: str = "", work_dir: Optional[str] = None, timeout: float = 10.0) -> Dict[str, Any]:
        """Start a desktop application executable (e.g., 'notepad.exe', 'calc.exe', or full file path)."""
        self._ensure_pywinauto()
        logger.info(f"Starting application: {app_path} args='{args}'")

        cmd = f'"{app_path}" {args}'.strip() if args else app_path
        app = Application(backend=self.backend).start(cmd, work_dir=work_dir, timeout=timeout)
        pid = app.process

        key = f"pid_{pid}"
        self._connected_apps[key] = app

        return {
            "success": True,
            "process_id": pid,
            "message": f"Successfully launched '{app_path}' (PID: {pid})"
        }

    def connect_app(
        self,
        title: Optional[str] = None,
        title_re: Optional[str] = None,
        handle: Optional[int] = None,
        process_id: Optional[int] = None,
        class_name: Optional[str] = None,
        timeout: float = 10.0
    ) -> Dict[str, Any]:
        """Connect to an already running desktop application window."""
        self._ensure_pywinauto()

        app_kwargs: Dict[str, Any] = {"backend": self.backend}
        connect_kwargs: Dict[str, Any] = {"timeout": timeout}
        
        if process_id:
            connect_kwargs["process"] = process_id
        elif handle:
            connect_kwargs["handle"] = handle
        elif title_re:
            connect_kwargs["title_re"] = title_re
        elif title:
            connect_kwargs["title_re"] = f".*{re.escape(title)}.*"
        elif class_name:
            connect_kwargs["class_name"] = class_name
        else:
            raise ValueError("Must specify title, title_re, handle, process_id, or class_name to connect.")

        logger.info(f"Connecting to app with params: {connect_kwargs}")
        app = Application(**app_kwargs).connect(**connect_kwargs)
        pid = app.process
        self._connected_apps[f"pid_{pid}"] = app

        return {
            "success": True,
            "process_id": pid,
            "message": f"Connected to application (PID: {pid})"
        }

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


