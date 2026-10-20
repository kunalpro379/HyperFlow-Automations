"""
Playwright Adapter: Implements ComputerUseAdapter for Playwright MCP/CLI.
Handles browser automation via Playwright.
"""

import logging
import asyncio
from typing import Any, Dict, Optional
import time

from ..base import (
    RuntimeAdapter,
    RuntimeCategory,
    RuntimeCapabilities,
    ObservationType,
    ActionRequest,
    ActionResult,
)

logger = logging.getLogger(__name__)


class PlaywrightAdapter(RuntimeAdapter):
    """Adapter for Playwright MCP browser automation (Singleton Browser Window)"""
    
    # Class-level shared singleton references ensuring strictly ONE browser window exists
    _shared_playwright_cm: Any = None
    _shared_playwright: Any = None
    _shared_browser: Any = None
    _shared_context: Any = None
    _shared_page: Any = None
    _browser_lock = asyncio.Lock()

    def __init__(self):
        super().__init__("playwright_mcp", RuntimeCategory.BROWSER)
        self.browsers: Dict[str, Any] = {}
        self.pages: Dict[str, Any] = {}
        self.contexts: Dict[str, Any] = {}
        self.playwright_cms: Dict[str, Any] = {}
        self.playwright = None
        self.chromium = None
    
    async def capabilities(self) -> RuntimeCapabilities:
        """Get Playwright capabilities"""
        return RuntimeCapabilities(
            runtime_id="playwright_mcp",
            category=RuntimeCategory.BROWSER,
            supported_os=["windows", "linux", "macos"],
            capabilities=["navigate", "click", "type", "search", "extract", "inspect", "screenshot", "dom_snapshot", "scroll"],
            session_mode="local",
            requires_auth=False,
            health_status="available",
            license="Apache-2.0",
            enabled=True,
        )
    
    async def initialize(self, config: Dict[str, Any] = None) -> bool:
        """Initialize Playwright"""
        self.health_status = "available"
        logger.info("Playwright adapter initialized and ready (single browser mode)")
        return True
    
    async def health_check(self) -> bool:
        """Check if Playwright is healthy"""
        return True

    def _get_active_page(self, session_id: Optional[str] = None):
        """Helper to get the current single active browser page"""
        if session_id and session_id in self.pages:
            p = self.pages[session_id]
            if p and not p.is_closed():
                return p
        if PlaywrightAdapter._shared_page and not PlaywrightAdapter._shared_page.is_closed():
            if session_id:
                self.pages[session_id] = PlaywrightAdapter._shared_page
            return PlaywrightAdapter._shared_page
        if PlaywrightAdapter._shared_context and PlaywrightAdapter._shared_context.pages:
            active = [p for p in PlaywrightAdapter._shared_context.pages if not p.is_closed()]
            if active:
                PlaywrightAdapter._shared_page = active[-1]
                if session_id:
                    self.pages[session_id] = PlaywrightAdapter._shared_page
                return PlaywrightAdapter._shared_page
        return None

    async def _cleanup_dead_browser(self):
        """Clean up dead or closed browser processes"""
        try:
            if PlaywrightAdapter._shared_page and not PlaywrightAdapter._shared_page.is_closed():
                await PlaywrightAdapter._shared_page.close()
        except Exception:
            pass
        PlaywrightAdapter._shared_page = None

        try:
            if PlaywrightAdapter._shared_browser:
                await PlaywrightAdapter._shared_browser.close()
        except Exception:
            pass
        PlaywrightAdapter._shared_browser = None

        try:
            if PlaywrightAdapter._shared_playwright_cm:
                await PlaywrightAdapter._shared_playwright_cm.__aexit__(None, None, None)
        except Exception:
            pass
        PlaywrightAdapter._shared_playwright_cm = None
        PlaywrightAdapter._shared_playwright = None
    
    async def create_session(self, session_id: str, context: Dict[str, Any] = None) -> bool:
        """Create or reuse single persistent browser session (Strictly 1 Chrome instance)"""
        try:
            await super().create_session(session_id, context)
            
            async with PlaywrightAdapter._browser_lock:
                # 1. Reuse existing single active browser instance if already running
                if PlaywrightAdapter._shared_browser and PlaywrightAdapter._shared_browser.is_connected():
                    active_p = self._get_active_page(session_id)
                    if active_p and not active_p.is_closed():
                        self.pages[session_id] = active_p
                        self.browsers[session_id] = PlaywrightAdapter._shared_browser
                        self.contexts[session_id] = PlaywrightAdapter._shared_context
                        logger.info(f"Reusing existing single Chromium browser window for session: {session_id}")
                        return True
                    
                    # If page was closed, reopen a single page in existing context
                    if PlaywrightAdapter._shared_context:
                        active_pages = [p for p in PlaywrightAdapter._shared_context.pages if not p.is_closed()]
                        if active_pages:
                            PlaywrightAdapter._shared_page = active_pages[-1]
                        else:
                            PlaywrightAdapter._shared_page = await PlaywrightAdapter._shared_context.new_page()
                            await PlaywrightAdapter._shared_page.add_init_script("""
                                Object.defineProperty(navigator, 'webdriver', {
                                    get: () => undefined
                                });
                            """)
                        self.pages[session_id] = PlaywrightAdapter._shared_page
                        self.browsers[session_id] = PlaywrightAdapter._shared_browser
                        self.contexts[session_id] = PlaywrightAdapter._shared_context
                        logger.info(f"Restored active page in existing single Chromium browser for session: {session_id}")
                        return True

                # 2. No active browser - launch single Chrome instance ONCE
                await self._cleanup_dead_browser()

                from playwright.async_api import async_playwright
                pw_cm = async_playwright()
                pw_inst = await pw_cm.start()
                PlaywrightAdapter._shared_playwright_cm = pw_cm
                PlaywrightAdapter._shared_playwright = pw_inst
                
                # Launch single visible Chromium browser on screen (headless=False)
                browser = await pw_inst.chromium.launch(
                    headless=False,
                    slow_mo=0,
                    args=[
                        "--start-maximized",
                        "--window-size=1920,1080",
                        "--window-position=0,0",
                        "--force-device-scale-factor=1",
                        "--disable-blink-features=AutomationControlled",
                        "--disable-infobars",
                        "--no-sandbox",
                        "--disable-dev-shm-usage",
                    ],
                    ignore_default_args=["--enable-automation"],
                )
                PlaywrightAdapter._shared_browser = browser
                self.browsers[session_id] = browser
                
                # Create stealth context with real desktop Chrome user agent and native full monitor resolution
                browser_context = await browser.new_context(
                    user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
                    no_viewport=True,
                    locale="en-US",
                    timezone_id="Asia/Kolkata",
                )
                PlaywrightAdapter._shared_context = browser_context
                self.contexts[session_id] = browser_context

                # Automatically track and switch to new popup / target="_blank" tabs
                def _handle_new_page(new_p):
                    logger.info(f"Active browser tab switched: {new_p.url or 'about:blank'}")
                    PlaywrightAdapter._shared_page = new_p
                    for sid in list(self.pages.keys()):
                        self.pages[sid] = new_p

                browser_context.on("page", _handle_new_page)

                page = await browser_context.new_page()
                await page.add_init_script("""
                    Object.defineProperty(navigator, 'webdriver', {
                        get: () => undefined
                    });
                """)
                PlaywrightAdapter._shared_page = page
                self.pages[session_id] = page

                try:
                    await page.bring_to_front()
                    dims = await page.evaluate("() => ({ screenW: window.screen.width, screenH: window.screen.height, innerW: window.innerWidth, innerH: window.innerHeight })")
                    logger.info(f"Single visible Chromium window opened in full resolution: {dims.get('screenW')}x{dims.get('screenH')} (viewport: {dims.get('innerW')}x{dims.get('innerH')})")
                except Exception:
                    logger.info(f"Single visible browser window opened for session: {session_id}")
                return True
        
        except Exception as e:
            logger.error(f"Failed to create single browser session: {e}", exc_info=True)
            return False
    
    async def observe(self, session_id: str, observation_type: ObservationType = None) -> Dict[str, Any]:
        """Get current page state from single active browser"""
        try:
            page = self._get_active_page(session_id)
            if not page or page.is_closed():
                return {"error": "No active browser page"}
            
            page = self.pages[session_id]
            observation_type = observation_type or ObservationType.SCREENSHOT
            
            if observation_type == ObservationType.SCREENSHOT:
                screenshot = await page.screenshot()
                return {
                    "type": "screenshot",
                    "data": screenshot,
                    "url": page.url,
                }
            
            elif observation_type == ObservationType.DOM_SNAPSHOT:
                dom = await page.content()
                return {
                    "type": "dom_snapshot",
                    "html": dom,
                    "url": page.url,
                }
            
            elif observation_type == ObservationType.ACCESSIBILITY_TREE:
                # Get accessibility tree
                tree = await page.evaluate("() => document.documentElement.outerHTML")
                return {
                    "type": "accessibility_tree",
                    "tree": tree,
                    "url": page.url,
                }
            
            return {"error": "Unknown observation type"}
        
        except Exception as e:
            logger.error(f"Observation failed: {e}")
            return {"error": str(e)}
    
    async def _safe_fast_click(self, locator) -> bool:
        """Instant robust click that never hangs on 'element outside of viewport' or sticky containers"""
        try:
            # 1. Evaluate scroll + click directly in page JS context (bypasses Playwright viewport checks)
            await locator.evaluate("el => { el.scrollIntoView({block: 'center', inline: 'center'}); el.click(); }", timeout=800)
            return True
        except Exception:
            pass
        try:
            await locator.dispatch_event("click", timeout=600)
            return True
        except Exception:
            pass
        try:
            await locator.click(force=True, timeout=800)
            return True
        except Exception:
            pass
        try:
            await locator.scroll_into_view_if_needed(timeout=400)
            await locator.click(timeout=800)
            return True
        except Exception:
            return False

    async def execute(self, request: ActionRequest) -> ActionResult:
        """Execute an action"""
        start_time = time.time()
        
        try:
            # Ensure single browser session and active window exist
            page = self._get_active_page(request.session_id)
            if not page or page.is_closed():
                logger.info(f"Session {request.session_id} has no open page. Initializing single browser session...")
                await self.create_session(request.session_id)
                page = self._get_active_page(request.session_id)

            if not page or page.is_closed():
                return ActionResult(
                    success=False,
                    runtime_id=self.runtime_id,
                    category=RuntimeCategory.BROWSER,
                    observation_type=ObservationType.SCREENSHOT,
                    data={},
                    error="Single browser session could not be established",
                )
            
            # Execute action
            import urllib.parse
            if request.action_type in ["navigate", "browse"]:
                url = request.arguments.get("url") or (request.target.get("url") if isinstance(request.target, dict) else str(request.target or ""))
                url = url.strip()
                if not url.startswith("http://") and not url.startswith("https://"):
                    if "." in url and " " not in url:
                        url = f"https://{url}"
                    else:
                        url = f"https://www.google.com/search?q={urllib.parse.quote_plus(url)}"
                await page.goto(url, wait_until="domcontentloaded", timeout=request.timeout_ms)
                async def _safe_title() -> str:
                    try:
                        await page.wait_for_load_state("domcontentloaded", timeout=1500)
                        return await page.title()
                    except Exception:
                        return getattr(page, "url", "Browser Window")

                await page.wait_for_timeout(500)
                result_data = {"url": page.url, "title": await _safe_title()}
            
            elif request.action_type == "search":
                query = request.arguments.get("query") or request.arguments.get("text") or (request.target.get("query") if isinstance(request.target, dict) else str(request.target or ""))
                search_filled = False
                for sel in ["textarea[name='q']", "input[name='q']", "input[type='search']", "input[type='text']"]:
                    try:
                        loc = page.locator(sel).first
                        if await loc.is_visible(timeout=800):
                            await loc.fill(query)
                            await page.keyboard.press("Enter")
                            await page.wait_for_timeout(800)
                            search_filled = True
                            break
                    except Exception:
                        pass
                if not search_filled:
                    search_url = f"https://www.google.com/search?q={urllib.parse.quote_plus(query)}"
                    await page.goto(search_url, wait_until="domcontentloaded", timeout=request.timeout_ms)
                    await page.wait_for_timeout(800)
                
                async def _safe_title() -> str:
                    try:
                        await page.wait_for_load_state("domcontentloaded", timeout=1500)
                        return await page.title()
                    except Exception:
                        return getattr(page, "url", "Browser Window")

                result_data = {"action": "searched", "query": query, "url": page.url, "title": await _safe_title()}
            
            elif request.action_type == "click":
                raw_target = request.target.get("selector") if isinstance(request.target, dict) else str(request.target or "")
                raw_text = request.arguments.get("text") or (request.target.get("text") if isinstance(request.target, dict) else "") or raw_target
                clicked = False
                
                # Check if raw_target is an XPath or CSS selector
                is_selector = (
                    raw_target.startswith("xpath=")
                    or raw_target.startswith("//")
                    or raw_target.startswith("(")
                    or any(raw_target.startswith(ch) for ch in ["#", ".", "[", "button", "a", "input", "img", "div"])
                )
                if is_selector:
                    try:
                        loc = page.locator(raw_target).first
                        if await self._safe_fast_click(loc):
                            clicked = True
                    except Exception:
                        pass
                
                # Role / button / link / text matching with viewport-safe fast click
                if not clicked:
                    candidates = []
                    if raw_text:
                        candidates.append(raw_text)
                        for part in raw_text.replace("|", "-").split("-"):
                            cleaned_part = part.strip()
                            if len(cleaned_part) >= 2 and cleaned_part not in candidates:
                                candidates.append(cleaned_part)
                    
                    for cand in candidates:
                        # 1. Try get_by_role (button or link)
                        try:
                            loc = page.get_by_role("button", name=cand, exact=False).first
                            if await loc.is_visible(timeout=500):
                                if await self._safe_fast_click(loc):
                                    clicked = True
                                    break
                        except Exception:
                            pass
                        
                        try:
                            loc = page.get_by_role("link", name=cand, exact=False).first
                            if await loc.is_visible(timeout=500):
                                if await self._safe_fast_click(loc):
                                    clicked = True
                                    break
                        except Exception:
                            pass

                        # 2. Try get_by_text
                        try:
                            loc = page.get_by_text(cand, exact=False).first
                            if await loc.is_visible(timeout=500):
                                if await self._safe_fast_click(loc):
                                    clicked = True
                                    break
                        except Exception:
                            pass
                        
                        # 3. Try locator with xpath / has-text
                        try:
                            loc = page.locator(f"button:has-text('{cand}'), a:has-text('{cand}'), [aria-label*='{cand}' i]").first
                            if await loc.is_visible(timeout=500):
                                if await self._safe_fast_click(loc):
                                    clicked = True
                                    break
                        except Exception:
                            pass
                
                await page.wait_for_timeout(400)
                result_data = {"action": "clicked", "target": raw_target, "url": page.url, "clicked": clicked}
                if not clicked:
                    execution_time = (time.time() - start_time) * 1000
                    return ActionResult(
                        success=False,
                        runtime_id=self.runtime_id,
                        category=RuntimeCategory.BROWSER,
                        observation_type=ObservationType.SCREENSHOT,
                        data=result_data,
                        error=f"Element '{raw_target}' could not be clicked (not visible, outside viewport, or not found).",
                        execution_time_ms=execution_time,
                    )
            
            elif request.action_type == "type":
                selector = request.arguments.get("selector") or (request.target.get("selector") if isinstance(request.target, dict) else str(request.target or ""))
                text = request.arguments.get("text") or request.arguments.get("value") or ""
                press_enter = request.arguments.get("press_enter", True)
                
                typed = False
                target_loc = None
                
                # 1. Try CSS selector if provided and valid
                if selector and not selector.startswith("{"):
                    try:
                        loc = page.locator(selector).first
                        if await loc.is_visible(timeout=500):
                            if not await loc.is_disabled():
                                target_loc = loc
                    except Exception:
                        pass
                
                # 2. Try placeholder matching if selector was descriptive
                if not target_loc and selector:
                    clean_term = selector.replace("input", "").replace("chat", "").strip()
                    if clean_term:
                        try:
                            loc = page.get_by_placeholder(clean_term, exact=False).first
                            if await loc.is_visible(timeout=400) and not await loc.is_disabled():
                                target_loc = loc
                        except Exception:
                            pass
                
                # 3. Interactive enabled inputs fallback (never block on disabled textareas)
                if not target_loc:
                    for fallback_sel in [
                        "textarea:not([disabled])",
                        "textarea.chat-input:not([disabled])",
                        "textarea[placeholder*='message' i]:not([disabled])",
                        "textarea[placeholder*='chat' i]:not([disabled])",
                        "div[contenteditable='true']:not([disabled])",
                        "input[placeholder*='message' i]:not([disabled])",
                        "input[type='text']:not([disabled])",
                        "input:not([disabled]):not([type='hidden']):not([type='radio']):not([type='checkbox']):not([type='button']):not([type='submit'])",
                    ]:
                        try:
                            loc = page.locator(fallback_sel).first
                            if await loc.is_visible(timeout=300):
                                if not await loc.is_disabled():
                                    target_loc = loc
                                    break
                        except Exception:
                            pass
                
                if target_loc:
                    try:
                        if await target_loc.is_disabled():
                            logger.info("Chat input is currently disabled. Skipping type action instantly.")
                        else:
                            try:
                                await target_loc.scroll_into_view_if_needed(timeout=400)
                            except Exception:
                                pass
                            try:
                                await target_loc.click(timeout=600)
                            except Exception:
                                try:
                                    await target_loc.click(force=True, timeout=400)
                                except Exception:
                                    pass
                            
                            # Instant text fill + input event dispatch
                            await target_loc.fill(text)
                            await target_loc.dispatch_event("input")
                            typed = True
                    except Exception as e:
                        logger.warning(f"Error typing into element: {e}")
                else:
                    # Direct keyboard type fallback
                    try:
                        await page.keyboard.type(text, delay=10)
                        typed = True
                    except Exception:
                        pass
                
                if press_enter and typed:
                    try:
                        await page.keyboard.press("Enter")
                    except Exception:
                        pass
                    # If on a chat page with a Send button, click it too if visible
                    try:
                        send_btn = page.locator("button:has-text('Send'), button[aria-label*='Send' i], .send-btn, button[type='submit']").first
                        if await send_btn.is_visible(timeout=300) and not await send_btn.is_disabled():
                            await self._safe_fast_click(send_btn)
                    except Exception:
                        pass
                    await page.wait_for_timeout(300)
                
                result_data = {"action": "typed", "text": text, "url": page.url, "typed": typed}
                if not typed:
                    execution_time = (time.time() - start_time) * 1000
                    return ActionResult(
                        success=False,
                        runtime_id=self.runtime_id,
                        category=RuntimeCategory.BROWSER,
                        observation_type=ObservationType.SCREENSHOT,
                        data=result_data,
                        error=f"Could not type into '{selector}'. Element not found or input is currently disabled.",
                        execution_time_ms=execution_time,
                    )
            
            elif request.action_type in ["extract", "inspect"]:
                selector = request.target.get("selector") if isinstance(request.target, dict) else None
                title = await page.title()
                if selector:
                    elements = await page.query_selector_all(selector)
                    extracted_text = [await el.text_content() for el in elements]
                else:
                    extracted_text = await page.evaluate("() => document.body ? document.body.innerText.slice(0, 3000) : ''")
                result_data = {"title": title, "url": page.url, "extracted": extracted_text}
            
            elif request.action_type == "scroll":
                delta_y = request.arguments.get("delta_y", 500)
                await page.mouse.wheel(0, delta_y)
                await page.wait_for_timeout(800)
                result_data = {"action": "scrolled", "delta_y": delta_y, "url": page.url}
            
            elif request.action_type == "screenshot":
                screenshot = await page.screenshot()
                result_data = {"screenshot": screenshot, "url": page.url}
            
            else:
                return ActionResult(
                    success=False,
                    runtime_id=self.runtime_id,
                    category=RuntimeCategory.BROWSER,
                    observation_type=ObservationType.SCREENSHOT,
                    data={},
                    error=f"Unknown action type: {request.action_type}",
                )
            
            # Record if recording is enabled
            await self._record_action(request.session_id, {
                "action": request.action_type,
                "target": request.target,
                "arguments": request.arguments,
                "timestamp": time.time(),
            })
            
            # Add to history
            await self._add_to_history(request.session_id, {
                "action": request.action_type,
                "success": True,
                "timestamp": time.time(),
            })
            
            execution_time = (time.time() - start_time) * 1000  # Convert to ms
            
            return ActionResult(
                success=True,
                runtime_id=self.runtime_id,
                category=RuntimeCategory.BROWSER,
                observation_type=ObservationType.SCREENSHOT,
                data=result_data,
                execution_time_ms=execution_time,
            )
        
        except Exception as e:
            logger.error(f"Action execution failed: {e}")
            
            await self._add_to_history(request.session_id, {
                "action": request.action_type,
                "success": False,
                "error": str(e),
                "timestamp": time.time(),
            })
            
            execution_time = (time.time() - start_time) * 1000
            
            return ActionResult(
                success=False,
                runtime_id=self.runtime_id,
                category=RuntimeCategory.BROWSER,
                observation_type=ObservationType.SCREENSHOT,
                data={},
                error=str(e),
                execution_time_ms=execution_time,
            )
    
    async def verify(self, session_id: str, condition: Dict[str, Any]) -> bool:
        """Verify a condition"""
        try:
            if session_id not in self.pages:
                return False
            
            page = self.pages[session_id]
            
            # Simple verification patterns
            if "text_contains" in condition:
                content = await page.content()
                return condition["text_contains"] in content
            
            if "selector_visible" in condition:
                element = await page.query_selector(condition["selector_visible"])
                return element is not None
            
            if "url_equals" in condition:
                return page.url == condition["url_equals"]
            
            if "url_contains" in condition:
                return condition["url_contains"] in page.url
            
            return True
        
        except Exception as e:
            logger.error(f"Verification failed: {e}")
            return False
    
    async def close_session(self, session_id: str) -> bool:
        """Detach session mapping while keeping the single Chromium window alive for upcoming tasks"""
        try:
            self.pages.pop(session_id, None)
            self.browsers.pop(session_id, None)
            if hasattr(self, "contexts"):
                self.contexts.pop(session_id, None)
            
            await super().close_session(session_id)
            logger.info(f"Browser session detached: {session_id} (single browser instance kept active)")
            return True
        
        except Exception as e:
            logger.error(f"Failed to detach session: {e}")
            return False

    async def close_all(self) -> bool:
        """Completely shutdown the single browser instance on application exit"""
        try:
            await self._cleanup_dead_browser()
            self.pages.clear()
            self.browsers.clear()
            if hasattr(self, "contexts"):
                self.contexts.clear()
            logger.info("Single Chromium browser instance closed completely")
            return True
        except Exception as e:
            logger.error(f"Failed to close single browser instance: {e}")
            return False
    
    async def replay(self, session_id: str, replay_data: Dict[str, Any]) -> bool:
        """Replay recorded actions"""
        try:
            if session_id not in self.pages:
                return False
            
            page = self.pages[session_id]
            
            for action_data in replay_data.get("replay_data", []):
                action_type = action_data.get("action")
                target = action_data.get("target")
                arguments = action_data.get("arguments", {})
                
                if action_type == "navigate":
                    url = arguments.get("url")
                    await page.goto(url)
                
                elif action_type == "click":
                    selector = target.get("selector") if target else None
                    if selector:
                        await page.click(selector)
                
                elif action_type == "type":
                    selector = target.get("selector") if target else None
                    text = arguments.get("text")
                    if selector and text:
                        await page.fill(selector, text)
                
                # Small delay between actions
                await asyncio.sleep(0.5)
            
            logger.info(f"Replay completed for session: {session_id}")
            return True
        
        except Exception as e:
            logger.error(f"Replay failed: {e}")
            return False
