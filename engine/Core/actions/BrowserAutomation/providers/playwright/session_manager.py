"""
Browser Session Manager
Thread-safe, object-oriented manager for persistent browser automation sessions.
Manages persistent browser profiles, multi-tab routing, and lifecycle across actions.
"""
import asyncio
import threading
import os
import sys
import logging
from typing import Dict, Any, Optional, Tuple, Callable
import concurrent.futures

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
    """
    Central manager for browser sessions.
    Configurable via environment variables and node options.
    """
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

        # Configurable paths & defaults from environment
        project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
        self.base_sessions_dir = os.environ.get(
            "CHROME_SESSIONS_DIR",
            os.path.join(project_root, "ChromeSessions")
        )
        self.default_channel = os.environ.get("BROWSER_CHANNEL", "chrome")
        self.default_headless = os.environ.get("BROWSER_HEADLESS", "false").lower() in ("true", "1", "yes")
        self.default_slow_mo = int(os.environ.get("BROWSER_SLOW_MO", "80"))

    def resolve_user_data_dir(self, session_id: str, custom_dir: Optional[str] = None) -> str:
        """Safely resolves and creates user_data_dir for a given session."""
        candidate = (custom_dir or "").strip()
        if not candidate:
            candidate = os.path.join(self.base_sessions_dir, session_id)

        try:
            os.makedirs(candidate, exist_ok=True)
            return candidate
        except Exception as e:
            logger.warning(f"Could not create session dir '{candidate}': {e}. Using user home fallback.")
            fallback = os.path.join(os.path.expanduser("~"), ".hyperflow", "ChromeSessions", session_id)
            os.makedirs(fallback, exist_ok=True)
            return fallback

    def get_or_create_session(
        self,
        session_id: str,
        channel: Optional[str] = None,
        user_data_dir: Optional[str] = None,
        headless: Optional[bool] = None,
        slow_mo: Optional[int] = None
    ) -> Tuple[asyncio.AbstractEventLoop, Any]:
        """
        Returns (loop, page) for an active session, launching the browser if not already open.
        """
        channel = channel or self.default_channel
        user_data_dir = self.resolve_user_data_dir(session_id, user_data_dir)
        is_headless = self.default_headless if headless is None else headless
        slow_motion = self.default_slow_mo if slow_mo is None else slow_mo

        with self._session_lock:
            # Check existing session
            if session_id in self._sessions:
                sess = self._sessions[session_id]
                alive_pages = sess.get_alive_pages()
                if alive_pages:
                    sess.page = alive_pages[-1]
                    logger.info(f"Reusing existing Chrome window for '{session_id}' (Active tabs: {len(alive_pages)})")
                    return sess.loop, sess.page

                logger.info(f"Session '{session_id}' has no alive tabs. Recreating session.")
                self._sessions.pop(session_id, None)

            # Create new dedicated thread and event loop for this session
            loop = asyncio.new_event_loop()
            result: Dict[str, Any] = {}
            ready = threading.Event()

            async def _init_browser():
                try:
                    from playwright.async_api import async_playwright
                    pw = await async_playwright().start()

                    launch_args = [
                        "--disable-blink-features=AutomationControlled",
                        "--no-first-run",
                        "--no-default-browser-check",
                    ]
                    if not is_headless:
                        launch_args.append("--auto-open-devtools-for-tabs")

                    browser = None
                    try:
                        logger.info(f"Launching Chrome channel '{channel}' for session '{session_id}'...")
                        browser = await pw.chromium.launch_persistent_context(
                            user_data_dir=user_data_dir,
                            headless=is_headless,
                            channel=channel,
                            args=launch_args,
                            ignore_default_args=["--enable-automation"],
                            slow_mo=slow_motion,
                        )
                        logger.info(f"Chrome launched successfully for session '{session_id}'.")
                    except Exception as chrome_err:
                        logger.warning(f"Chrome channel '{channel}' failed ({chrome_err}). Falling back to Chromium...")
                        browser = await pw.chromium.launch_persistent_context(
                            user_data_dir=user_data_dir,
                            headless=is_headless,
                            args=launch_args,
                            ignore_default_args=["--enable-automation"],
                            slow_mo=slow_motion,
                        )

                    page = browser.pages[0] if browser.pages else await browser.new_page()
                    result["pw"] = pw
                    result["browser"] = browser
                    result["page"] = page
                except Exception as e:
                    logger.error(f"Failed to initialize browser session: {e}")
                    result["error"] = e
                finally:
                    ready.set()

                # Keep loop alive for future coroutines
                while True:
                    await asyncio.sleep(1)

            def _thread_target():
                asyncio.set_event_loop(loop)
                loop.run_until_complete(_init_browser())

            thread = threading.Thread(target=_thread_target, daemon=True, name=f"SessionThread-{session_id}")
            thread.start()
            ready.wait(timeout=35)

            if "error" in result:
                raise result["error"]

            if not result.get("page"):
                raise RuntimeError(f"Timeout launching browser for session '{session_id}'")

            session_obj = BrowserSession(
                session_id=session_id,
                loop=loop,
                browser=result["browser"],
                page=result["page"],
                user_data_dir=user_data_dir
            )
            self._sessions[session_id] = session_obj
            return loop, session_obj.page

    def run_on_session(self, session_id: str, coro_fn: Callable, *args, **kwargs) -> Any:
        """
        Runs an async coroutine on the session's loop and blocks synchronously until complete.
        Features multi-tab awareness to switch tabs if target selector is on another tab.
        """
        channel = kwargs.pop("_channel", None)
        user_data_dir = kwargs.pop("_user_data_dir", None)
        headless = kwargs.pop("_headless", None)
        timeout = kwargs.pop("_timeout", 600)

        loop, page = self.get_or_create_session(
            session_id=session_id,
            channel=channel,
            user_data_dir=user_data_dir,
            headless=headless
        )

        future = concurrent.futures.Future()

        async def _run():
            try:
                target_page = page
                sess = self._sessions.get(session_id)
                if sess and sess.browser:
                    alive = sess.get_alive_pages()
                    if alive:
                        target_page = alive[-1]
                    elif target_page is None or target_page.is_closed():
                        target_page = await sess.browser.new_page()
                    sess.page = target_page

                if not target_page or target_page.is_closed():
                    raise RuntimeError(f"No active page available for session '{session_id}'")

                # Multi-tab routing check
                action_data = args[0] if (args and isinstance(args[0], dict)) else {}
                target_selector = action_data.get("selector") or action_data.get("url")
                if sess and sess.browser and target_selector and not action_data.get("type", "").startswith("browser_navigate"):
                    alive = sess.get_alive_pages()
                    if len(alive) > 1:
                        has_elem = False
                        try:
                            primary = target_selector.split(",")[0].strip()
                            has_elem = bool(await target_page.query_selector(primary))
                        except Exception:
                            pass

                        if not has_elem:
                            for other_p in reversed(alive):
                                if other_p != target_page:
                                    try:
                                        primary = target_selector.split(",")[0].strip()
                                        if await other_p.query_selector(primary):
                                            logger.info(f"Target '{primary}' found in tab '{other_p.url}'. Bringing to front.")
                                            await other_p.bring_to_front()
                                            target_page = other_p
                                            sess.page = target_page
                                            break
                                    except Exception:
                                        pass

                result = await coro_fn(target_page, *args, **kwargs)
                future.set_result(result)
            except Exception as e:
                future.set_exception(e)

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
                    "user_data_dir": sess.user_data_dir
                }
        return None

    def close_session(self, session_id: str):
        """Gracefully closes browser and terminates session thread."""
        with self._session_lock:
            sess = self._sessions.pop(session_id, None)
            if sess and sess.browser:
                async def _close():
                    try:
                        await sess.browser.close()
                    except Exception:
                        pass
                asyncio.run_coroutine_threadsafe(_close(), sess.loop)


# ── Backward-Compatible Top-Level Exports ─────────────────────────────────────

session_manager = BrowserSessionManager()

def run_on_session(session_id: str, coro_fn, *args, **kwargs):
    return session_manager.run_on_session(session_id, coro_fn, *args, **kwargs)

def get_session(session_id: str):
    return session_manager.get_session(session_id)

def close_session(session_id: str):
    return session_manager.close_session(session_id)
