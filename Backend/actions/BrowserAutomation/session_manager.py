"""
Browser Session Manager
Keeps persistent browser sessions alive across multiple node executions.
Uses the real installed Chrome (channel='chrome') with a user data directory
so cookies / logins are preserved across runs.
"""
import asyncio
import threading
import os

# ── Global session store ──────────────────────────────────────────────────────
# Maps session_id → { 'browser': Browser, 'context': BrowserContext, 'page': Page, 'loop': EventLoop }
_SESSIONS: dict = {}
_SESSIONS_LOCK = threading.Lock()

# Default user-data-dir so Chrome preserves cookies / login state
DEFAULT_USER_DATA = os.path.join(os.path.dirname(__file__), ".chrome_profile")


def _get_or_create_session(session_id: str, channel: str, user_data_dir: str):
    """
    Returns an existing (loop, page) for session_id, or creates a new one.
    Always launches VISIBLE Chrome (no headless).
    """
    with _SESSIONS_LOCK:
        if session_id in _SESSIONS:
            sess = _SESSIONS[session_id]
            # Check if the page is still alive (BrowserContext doesn't have is_connected)
            try:
                if not sess['page'].is_closed():
                    print(f"  [Session] Reusing existing Chrome window for '{session_id}'")
                    return sess['loop'], sess['page']
            except Exception as e:
                print(f"  [Session] Session check failed: {e}")
            
            print(f"  [Session] Session '{session_id}' died. Cleaning up and recreating.")
            del _SESSIONS[session_id]

        # Create new loop + thread for this session
        loop = asyncio.new_event_loop()
        result = {}
        ready = threading.Event()

        async def _init():
            from playwright.async_api import async_playwright
            pw = await async_playwright().start()
            try:
                print(f"  [Session] Attempting to launch real Chrome for session '{session_id}'...")
                browser = await pw.chromium.launch_persistent_context(
                    user_data_dir=user_data_dir,
                    headless=False,
                    channel=channel,
                    args=[
                        '--disable-blink-features=AutomationControlled',
                        '--no-first-run',
                        '--no-default-browser-check',
                    ],
                    ignore_default_args=['--enable-automation'],
                    slow_mo=80,
                )
                page = browser.pages[0] if browser.pages else await browser.new_page()
                print(f"  [Session] [SUCCESS] Real Chrome launched successfully.")
            except Exception as e:
                print(f"  [Session] [WARNING] Real Chrome failed ({str(e)}). Falling back to basic Chromium...")
                # Fallback to plain Chromium (visible)
                browser = await pw.chromium.launch_persistent_context(
                    user_data_dir=user_data_dir,
                    headless=False,
                    args=['--disable-blink-features=AutomationControlled'],
                    ignore_default_args=['--enable-automation'],
                )
                page = browser.pages[0] if browser.pages else await browser.new_page()

            result['pw'] = pw
            result['browser'] = browser
            result['page'] = page
            ready.set()

            # Keep loop alive to process future coroutines
            while True:
                await asyncio.sleep(1)

        def run_loop():
            loop.run_until_complete(_init())

        t = threading.Thread(target=run_loop, daemon=True)
        t.start()
        ready.wait(timeout=30)

        sess = {
            'loop': loop,
            'browser': result.get('browser'),
            'page': result.get('page'),
        }
        _SESSIONS[session_id] = sess
        return loop, sess['page']


def run_on_session(session_id: str, coro_fn, *args, **kwargs):
    """
    Runs an async coroutine on the session's event loop and blocks until done.
    """
    import concurrent.futures

    channel = kwargs.pop('_channel', 'chrome')
    user_data_dir = kwargs.pop('_user_data_dir', DEFAULT_USER_DATA)
    
    # Ensure the profile directory is unique per session to prevent lock conflicts
    if not user_data_dir:
        user_data_dir = DEFAULT_USER_DATA
    unique_user_data_dir = f"{user_data_dir}_{session_id}"

    loop, page = _get_or_create_session(session_id, channel, unique_user_data_dir)

    future = concurrent.futures.Future()

    async def _run():
        try:
            result = await coro_fn(page, *args, **kwargs)
            future.set_result(result)
        except Exception as e:
            future.set_exception(e)

    asyncio.run_coroutine_threadsafe(_run(), loop)
    return future.result(timeout=60)


def close_session(session_id: str):
    """Close and clean up a browser session."""
    with _SESSIONS_LOCK:
        sess = _SESSIONS.pop(session_id, None)
        if sess:
            async def _close():
                try:
                    await sess['browser'].close()
                except Exception:
                    pass
            asyncio.run_coroutine_threadsafe(_close(), sess['loop'])
