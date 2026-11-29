"""
Browser Session Manager
Thread-safe manager for persistent Playwright browser sessions using BrowserLauncher & TabRouter.
"""
import asyncio
import concurrent.futures
import logging
import os
import threading
from typing import Any, Callable, Dict, Optional, Tuple

from .browser_launcher import BrowserLauncher
from .tab_router import TabRouter

logger = logging.getLogger("BrowserAutomation.SessionManager")


class BrowserSession:
    """Represents a single active browser automation session."""

    def __init__(self, session_id: str, loop: asyncio.AbstractEventLoop, browser: Any, page: Any, user_data_dir: str):
        self.session_id = session_id
        self.loop = loop
        self.browser = browser
        self.page = page
        self.user_data_dir = user_data_dir
        self.active_tab_index = 0

    @property
    def is_alive(self) -> bool:
        try:
            return bool(self.browser and self.page and not self.page.is_closed())
        except Exception:
            return False

    def get_alive_pages(self) -> list:
        if not self.browser:
            return []
        try:
            return [p for p in self.browser.pages if not p.is_closed()]
        except Exception:
            return []


class BrowserSessionManager:
    """Central singleton managing persistent browser windows across actions."""

    _instance = None
    _lock = threading.Lock()

    def __new__(cls):
        with cls._lock:
            if cls._instance is None:
                cls._instance = super(BrowserSessionManager, cls).__new__(cls)
                cls._instance._init_manager()
            return cls._instance

    def _init_manager(self):
        self._sessions: Dict[str, BrowserSession] = {}
        self._session_lock = threading.Lock()

        project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
        self.base_sessions_dir = os.environ.get("CHROME_SESSIONS_DIR", os.path.join(project_root, "ChromeSessions"))
        self.default_channel = os.environ.get("BROWSER_CHANNEL", "chrome")
        self.default_headless = os.environ.get("BROWSER_HEADLESS", "false").lower() in ("true", "1", "yes")
        self.default_slow_mo = int(os.environ.get("BROWSER_SLOW_MO", "60"))

    def resolve_user_data_dir(self, session_id: str, custom_dir: Optional[str] = None) -> str:
        candidate = (custom_dir or "").strip() or os.path.join(self.base_sessions_dir, session_id)
        try:
            os.makedirs(candidate, exist_ok=True)
            return candidate
        except Exception:
            fallback = os.path.join(os.path.expanduser("~"), ".hyperflow", "ChromeSessions", session_id)
            os.makedirs(fallback, exist_ok=True)
            return fallback

    def get_or_create_session(
        self,
        session_id: str,
        channel: Optional[str] = None,
        user_data_dir: Optional[str] = None,
        headless: Optional[bool] = None,
        slow_mo: Optional[int] = None,
        open_devtools: bool = False,
    ) -> Tuple[asyncio.AbstractEventLoop, Any]:
        channel = channel or self.default_channel
        resolved_dir = self.resolve_user_data_dir(session_id, user_data_dir)
        is_headless = self.default_headless if headless is None else headless
        slow_motion = self.default_slow_mo if slow_mo is None else slow_mo

        with self._session_lock:
            if session_id in self._sessions:
                sess = self._sessions[session_id]
                alive_pages = sess.get_alive_pages()
                if alive_pages:
                    sess.page = alive_pages[-1]
                    return sess.loop, sess.page
                self._sessions.pop(session_id, None)

            loop = asyncio.new_event_loop()
            result: Dict[str, Any] = {}
            ready = threading.Event()

            async def _init_browser():
                try:
                    pw, browser, page = await BrowserLauncher.launch_persistent(
                        channel=channel,
                        user_data_dir=resolved_dir,
                        headless=is_headless,
                        slow_mo=slow_motion,
                        open_devtools=open_devtools,
                    )
                    result["pw"] = pw
                    result["browser"] = browser
                    result["page"] = page
                except Exception as exc:
                    logger.error(f"Failed to initialize browser session: {exc}")
                    result["error"] = exc
                finally:
                    ready.set()

                while True:
                    await asyncio.sleep(1)

            threading.Thread(
                target=lambda: (asyncio.set_event_loop(loop), loop.run_until_complete(_init_browser())),
                daemon=True,
                name=f"SessionThread-{session_id}",
            ).start()
            ready.wait(timeout=35)

            if "error" in result:
                raise result["error"]
            if not result.get("page"):
                raise RuntimeError(f"Timeout launching browser for session '{session_id}'")

            sess_obj = BrowserSession(session_id, loop, result["browser"], result["page"], resolved_dir)
            self._sessions[session_id] = sess_obj
            return loop, sess_obj.page

    def run_on_session(self, session_id: str, coro_fn: Callable, *args, **kwargs) -> Any:
        channel = kwargs.pop("_channel", None)
        user_data_dir = kwargs.pop("_user_data_dir", None)
        headless = kwargs.pop("_headless", None)
        open_devtools = bool(kwargs.pop("_open_devtools", False))
        timeout = kwargs.pop("_timeout", 600)

        loop, page = self.get_or_create_session(
            session_id=session_id,
            channel=channel,
            user_data_dir=user_data_dir,
            headless=headless,
            open_devtools=open_devtools,
        )

        future = concurrent.futures.Future()

        async def _run():
            try:
                target_page = page
                sess = self._sessions.get(session_id)
                if sess and sess.browser:
                    alive = sess.get_alive_pages()
                    target_page = alive[-1] if alive else await sess.browser.new_page()
                    sess.page = target_page

                if not target_page or target_page.is_closed():
                    raise RuntimeError(f"No active page available for session '{session_id}'")

                action_data = args[0] if (args and isinstance(args[0], dict)) else {}
                target_page = await TabRouter.route_to_matching_tab(sess, target_page, action_data)
                future.set_result(await coro_fn(target_page, *args, **kwargs))
            except Exception as exc:
                future.set_exception(exc)

        asyncio.run_coroutine_threadsafe(_run(), loop)
        return future.result(timeout=timeout)

    def get_session(self, session_id: str) -> Optional[Dict[str, Any]]:
        with self._session_lock:
            sess = self._sessions.get(session_id)
            if sess and sess.is_alive:
                return {
                    "loop": sess.loop,
                    "browser": sess.browser,
                    "page": sess.page,
                    "session_id": sess.session_id,
                    "user_data_dir": sess.user_data_dir,
                }
        return None

    def close_session(self, session_id: str):
        with self._session_lock:
            sess = self._sessions.pop(session_id, None)
            if sess and sess.browser:
                async def _close():
                    try:
                        await sess.browser.close()
                    except Exception:
                        pass
                asyncio.run_coroutine_threadsafe(_close(), sess.loop)


session_manager = BrowserSessionManager()


def run_on_session(session_id: str, coro_fn, *args, **kwargs):
    return session_manager.run_on_session(session_id, coro_fn, *args, **kwargs)


def get_session(session_id: str):
    return session_manager.get_session(session_id)


def close_session(session_id: str):
    return session_manager.close_session(session_id)
