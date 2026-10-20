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

# Dynamically resolve ChromeSessions directory inside project root or fallback safely
_CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
# WorkflowEngine directory is 3 levels up: BrowserAutomation -> actions -> Backend -> WorkflowEngine
_PROJECT_ROOT = os.path.abspath(os.path.join(_CURRENT_DIR, "..", "..", ".."))

# Default user-data-dir so Chrome preserves cookies / login state
BASE_CHROME_SESSIONS_DIR = os.environ.get(
    "CHROME_SESSIONS_DIR",
    os.path.join(_PROJECT_ROOT, "ChromeSessions")
)

def _resolve_user_data_dir(session_id: str, custom_dir: str = None) -> str:
    """
    Safely resolves and creates user_data_dir for a given session.
    Falls back to user home or temp directory if project folder is unwritable or invalid.
    """
    candidate = (custom_dir or "").strip()
    if not candidate:
        candidate = os.path.join(BASE_CHROME_SESSIONS_DIR, session_id)

    try:
        os.makedirs(candidate, exist_ok=True)
        return candidate
    except Exception as e:
        print(f"  [Session] Warning: Could not create session dir '{candidate}': {e}. Using user home fallback.")
        fallback = os.path.join(os.path.expanduser("~"), ".workflow_engine", "ChromeSessions", session_id)
        os.makedirs(fallback, exist_ok=True)
        return fallback

def _get_or_create_session(session_id: str, channel: str, user_data_dir: str):
    """
    Returns an existing (loop, page) for session_id, or creates a new one.
    Always launches VISIBLE Chrome (no headless).
    """
    user_data_dir = _resolve_user_data_dir(session_id, user_data_dir)
        
    with _SESSIONS_LOCK:
        if session_id in _SESSIONS:
            sess = _SESSIONS[session_id]
            try:
                browser = sess.get('browser')
                if browser:
                    alive_pages = [p for p in browser.pages if not p.is_closed()]
                    if alive_pages:
                        sess['page'] = alive_pages[-1]
                        print(f"  [Session] Reusing existing Chrome window for '{session_id}' (Active tabs: {len(alive_pages)})")
                        return sess['loop'], sess['page']
                    elif sess.get('page') and not sess['page'].is_closed():
                        print(f"  [Session] Reusing existing Chrome window for '{session_id}'")
                        return sess['loop'], sess['page']
            except Exception as e:
                print(f"  [Session] Session check failed: {e}")
            
            print(f"  [Session] Session '{session_id}' died or all tabs closed. Cleaning up and recreating.")
            del _SESSIONS[session_id]

        # Create new loop + thread for this session
        loop = asyncio.new_event_loop()
        result = {}
        ready = threading.Event()

        async def _init():
            try:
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
                            '--auto-open-devtools-for-tabs',
                        ],
                        ignore_default_args=['--enable-automation'],
                        slow_mo=80,
                    )
                    page = browser.pages[0] if browser.pages else await browser.new_page()
                    print(f"  [Session] [SUCCESS] Real Chrome launched successfully with DevTools & UI enabled.")
                except Exception as e:
                    print(f"  [Session] [WARNING] Real Chrome failed ({str(e)}). Falling back to basic Chromium...")
                    # Fallback to plain Chromium (visible with devtools)
                    browser = await pw.chromium.launch_persistent_context(
                        user_data_dir=user_data_dir,
                        headless=False,
                        args=[
                            '--disable-blink-features=AutomationControlled',
                            '--auto-open-devtools-for-tabs'
                        ],
                        ignore_default_args=['--enable-automation'],
                    )
                    page = browser.pages[0] if browser.pages else await browser.new_page()

                result['pw'] = pw
                result['browser'] = browser
                result['page'] = page
            except Exception as e:
                print(f"  [Session] [ERROR] Failed to initialize browser session: {e}")
                result['error'] = e
            finally:
                ready.set()

            # Keep loop alive to process future coroutines
            while True:
                await asyncio.sleep(1)

        def run_loop():
            loop.run_until_complete(_init())

        t = threading.Thread(target=run_loop, daemon=True)
        t.start()
        ready.wait(timeout=30)

        if 'error' in result:
            raise result['error']

        if not result.get('page'):
            raise RuntimeError(f"Failed to launch browser session '{session_id}' within timeout.")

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
    user_data_dir = kwargs.pop('_user_data_dir', None)
    
    user_data_dir = _resolve_user_data_dir(session_id, user_data_dir)

    loop, page = _get_or_create_session(session_id, channel, user_data_dir)

    future = concurrent.futures.Future()

    async def _run():
        try:
            target_page = page
            sess = _SESSIONS.get(session_id)
            if sess and sess.get('browser'):
                browser = sess['browser']
                alive_pages = [p for p in browser.pages if not p.is_closed()]
                if alive_pages:
                    target_page = alive_pages[-1]
                elif target_page is None or target_page.is_closed():
                    target_page = await browser.new_page()
                sess['page'] = target_page

            if not target_page or target_page.is_closed():
                raise RuntimeError(f"No active page available for session '{session_id}'")

            # Multi-tab awareness: If this action targets a selector, check if it exists in current tab.
            # If not in current tab, search all open tabs in this context and switch to the one that contains it!
            action_data = args[0] if (args and isinstance(args[0], dict)) else {}
            target_selector = action_data.get('selector') or action_data.get('url')
            
            if sess and sess.get('browser') and target_selector and not action_data.get('type', '').startswith('browser_navigate'):
                browser = sess['browser']
                alive_pages = [p for p in browser.pages if not p.is_closed()]
                if len(alive_pages) > 1:
                    # Quick check if target_page already has this selector
                    has_elem = False
                    try:
                        primary_sel = target_selector.split(',')[0].strip()
                        has_elem = bool(await target_page.query_selector(primary_sel))
                    except Exception:
                        pass
                    
                    if not has_elem:
                        # Scan other open tabs for this element!
                        for other_page in reversed(alive_pages):
                            if other_page != target_page:
                                try:
                                    primary_sel = target_selector.split(',')[0].strip()
                                    if await other_page.query_selector(primary_sel):
                                        print(f"  [Session MultiTab] Found selector '{primary_sel}' in tab '{other_page.url}', switching active tab!")
                                        await other_page.bring_to_front()
                                        target_page = other_page
                                        sess['page'] = target_page
                                        break
                                except Exception:
                                    pass

            result = await coro_fn(target_page, *args, **kwargs)
            future.set_result(result)
        except Exception as e:
            future.set_exception(e)

    asyncio.run_coroutine_threadsafe(_run(), loop)
    # Default to 10 minutes timeout instead of 60 seconds (useful for recording)
    return future.result(timeout=600)

def get_session(session_id: str):
    """Returns the session dict containing loop, browser, and page for session_id if exists and alive."""
    with _SESSIONS_LOCK:
        sess = _SESSIONS.get(session_id)
        if sess and sess.get('page') and not sess['page'].is_closed():
            return sess
    return None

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

