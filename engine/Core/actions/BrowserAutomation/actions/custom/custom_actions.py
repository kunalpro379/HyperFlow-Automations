"""
Custom JavaScript, Viewport, Helper & Live Recording Actions
"""
import asyncio
import json
import logging
import urllib.request
from typing import Dict, Any

from ..base import BaseBrowserAction

logger = logging.getLogger("BrowserAutomation.LiveRecorder")


class ExecuteJsAction(BaseBrowserAction):
    action_type = "browser_execute_js"
    category = "Custom"
    description = "Executes arbitrary JavaScript in the context of the page or element."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        script = data.get("script") or data.get("value") or "() => document.title"
        raw_sel = data.get("selector", "")
        if raw_sel:
            selector = await self.resolve_selector(page, data)
            result = await page.eval_on_selector(selector, script)
        else:
            result = await page.evaluate(script)
        return {"js_result": result}


class HighlightAction(BaseBrowserAction):
    action_type = "browser_highlight"
    category = "Custom"
    description = "Visually highlights an element on the screen with an outline."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        duration = float(data.get("duration", 2.0))
        try:
            await page.locator(selector).highlight()
            await page.wait_for_timeout(int(duration * 1000))
        except Exception:
            script = """
            el => {
                const origBorder = el.style.border;
                el.style.border = '3px solid #ef4444';
                el.style.boxShadow = '0 0 10px rgba(239, 68, 68, 0.8)';
                setTimeout(() => {
                    el.style.border = origBorder;
                    el.style.boxShadow = '';
                }, 2000);
            }
            """
            await page.eval_on_selector(selector, script)
        return {"highlighted": selector}


class SubmitFormAction(BaseBrowserAction):
    action_type = "browser_submit_form"
    category = "Custom"
    description = "Submits a form element directly via HTMLFormElement.submit() or Enter."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        await page.eval_on_selector(selector, "el => el.dispatchEvent(new Event('submit', { bubbles: true })) || el.submit()")
        await page.wait_for_timeout(600)
        return {"form_submitted": selector, "title_after": await page.title()}


class SetViewportAction(BaseBrowserAction):
    action_type = "browser_set_viewport"
    category = "Custom"
    description = "Sets browser window resolution width and height."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        width = int(data.get("width", 1920))
        height = int(data.get("height", 1080))
        await page.set_viewport_size({"width": width, "height": height})
        return {"viewport_set": {"width": width, "height": height}}


class EmulateDeviceAction(BaseBrowserAction):
    action_type = "browser_emulate_device"
    category = "Custom"
    description = "Emulates mobile or tablet device screens."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        device_name = data.get("device", "iPhone 13")
        width = int(data.get("width", 390))
        height = int(data.get("height", 844))
        await page.set_viewport_size({"width": width, "height": height})
        return {"device_emulated": device_name, "viewport": {"width": width, "height": height}}


class SwitchFrameAction(BaseBrowserAction):
    action_type = "browser_switch_frame"
    category = "Custom"
    description = "Switches execution context to an iframe by selector or name."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        frame_selector = data.get("frameSelector") or data.get("selector") or "iframe"
        frame = page.frame_locator(frame_selector)
        count = await frame.locator("body").count()
        return {"switched_to_frame": frame_selector, "accessible": count > 0}


class CloseSessionAction(BaseBrowserAction):
    action_type = "browser_close"
    category = "Custom"
    description = "Closes the browser session."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        session_id = data.get("sessionId", "global_session")
        try:
            await page.close()
        except Exception:
            pass
        return {"closed_session": session_id}


# Client-side JavaScript injected into the live browser page
RECORDER_INJECT_JS = """
(() => {
    if (window.__hyperflow_rec_installed) return;
    window.__hyperflow_rec_installed = true;
    console.log('[Hyperflow] In-page Live Recorder active.');

    function computeSelector(el) {
        if (!el || el === document.body || el === document.documentElement) return 'body';

        for (const attr of ['data-testid', 'data-test-id', 'data-qa', 'data-cy', 'data-action', 'aria-label', 'placeholder', 'name', 'id']) {
            const v = el.getAttribute && el.getAttribute(attr);
            if (v && !/^[0-9]+$/.test(v) && v.length < 60) {
                if (attr === 'id') return '#' + CSS.escape(v);
                return `[${attr}="${v.replace(/"/g, '\\\\"')}"]`;
            }
        }

        const tag = el.tagName.toLowerCase();
        const text = (el.innerText || el.textContent || '').trim();
        if ((tag === 'button' || tag === 'a') && text && text.length < 35 && !text.includes('\\n')) {
            return `${tag}:has-text("${text.replace(/"/g, '\\\\"')}")`;
        }

        if (el.className && typeof el.className === 'string') {
            const firstClass = el.className.trim().split(/\\s+/)[0];
            if (firstClass && !firstClass.includes(':') && !firstClass.includes('[')) {
                return `${tag}.${CSS.escape(firstClass)}`;
            }
        }

        return tag;
    }

    function computeLabel(el) {
        return (el.innerText || el.textContent || el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.getAttribute('name') || el.tagName).trim().slice(0, 30);
    }

    // Intercept clicks (ignore text-input focus clicks to prevent fill noise)
    document.addEventListener('click', (e) => {
        const el = e.target;
        if (!el) return;
        const tag = el.tagName.toLowerCase();
        if (['input', 'textarea'].includes(tag) && !['checkbox', 'radio', 'submit', 'button', 'reset'].includes(el.type)) {
            return;
        }
        if (tag === 'select') return;
        const isCheck = tag === 'input' && (el.type === 'checkbox' || el.type === 'radio');
        const nodeType = isCheck ? 'browser_check' : 'browser_click';
        const sel = computeSelector(el);
        const lbl = computeLabel(el);

        if (window.__hyperflow_record_action) {
            window.__hyperflow_record_action({
                nodeType: nodeType,
                selector: sel,
                label: lbl ? `${isCheck ? 'Check' : 'Click'} ${lbl}` : `Click ${sel}`,
                tagName: tag,
                url: window.location.href
            });
        }
    }, true);

    // Intercept input changes (debounced + password masked)
    const fillTimers = new WeakMap();
    document.addEventListener('input', (e) => {
        const el = e.target;
        if (!el) return;
        const tag = el.tagName.toLowerCase();
        if (tag !== 'input' && tag !== 'textarea') return;
        if (['checkbox', 'radio', 'submit', 'button'].includes(el.type)) return;

        clearTimeout(fillTimers.get(el));
        fillTimers.set(el, setTimeout(() => {
            const sel = computeSelector(el);
            const isSensitive = el.type === 'password' || /password|secret|token|otp|cvv/i.test(el.name || el.id || '');
            const val = isSensitive ? '{{secret:password}}' : (el.value || '');
            const lbl = el.getAttribute('placeholder') || el.getAttribute('name') || 'Input';
            if (window.__hyperflow_record_action) {
                window.__hyperflow_record_action({
                    nodeType: 'browser_fill',
                    selector: sel,
                    value: val,
                    label: `Fill ${lbl}`,
                    tagName: tag,
                    url: window.location.href
                });
            }
        }, 550));
    }, true);

    // Intercept dropdown selects
    document.addEventListener('change', (e) => {
        const el = e.target;
        if (!el || el.tagName.toLowerCase() !== 'select') return;
        const sel = computeSelector(el);
        const optText = el.options && el.options[el.selectedIndex] ? el.options[el.selectedIndex].text : el.value;
        if (window.__hyperflow_record_action) {
            window.__hyperflow_record_action({
                nodeType: 'browser_dropdown',
                selector: sel,
                value: el.value,
                label: `Select "${optText}"`,
                tagName: 'select',
                url: window.location.href
            });
        }
    }, true);

    // Intercept special keys (Enter, Escape, Tab)
    document.addEventListener('keydown', (e) => {
        if (['Enter', 'Escape', 'Tab'].includes(e.key)) {
            const el = e.target;
            const sel = el ? computeSelector(el) : 'body';
            if (window.__hyperflow_record_action) {
                window.__hyperflow_record_action({
                    nodeType: 'browser_press',
                    key: e.key,
                    selector: sel,
                    label: `Press ${e.key}`,
                    url: window.location.href
                });
            }
        }
    }, true);
})();
"""


class RecordCodeGenAction(BaseBrowserAction):
    action_type = "browser_record"
    category = "Custom"
    description = "Launches interactive Playwright live recorder, navigates to target URL, streams actions to canvas in real-time, and compiles executable Playwright script."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        session_id = data.get("sessionId", "global_session")
        url = data.get("url") or "https://google.com"
        from ...codegen.playwright_generator import SessionCodeRecorder

        recorder = SessionCodeRecorder()

        def broadcast_live_node(node_dict: Dict[str, Any]):
            """Broadcasts recorded node to Node.js backend on port 3000 to trigger SSE."""
            try:
                post_data = json.dumps(node_dict).encode("utf-8")
                req = urllib.request.Request(
                    "http://localhost:3000/api/live-record",
                    data=post_data,
                    headers={"Content-Type": "application/json"}
                )
                urllib.request.urlopen(req, timeout=2.0)
            except Exception as err:
                logger.debug(f"Broadcast live record notice: {err}")

        # 1. Navigate to target URL
        if url:
            if not url.startswith("http://") and not url.startswith("https://"):
                url = "https://" + url
            logger.info(f"[LiveRecorder] Navigating to {url}")
            try:
                await page.goto(url, wait_until="domcontentloaded", timeout=30000)
            except Exception as e:
                logger.warning(f"Goto warning: {e}")

            # Record navigation step and broadcast to canvas
            nav_step = {
                "nodeType": "browser_open",
                "url": url,
                "label": f"Go to {url}",
                "sessionId": session_id
            }
            recorder.record_step(session_id, {"type": "browser_open", "url": url})
            broadcast_live_node(nav_step)

        # 2. Expose binding for in-page action recorder
        async def on_user_action(source, action_payload):
            try:
                action_payload["sessionId"] = session_id
                action_type = action_payload.get("nodeType", "browser_click")
                logger.info(f"[LiveRecorder] Captured action: {action_type} on {action_payload.get('selector')}")

                # Add step to generator
                step_data = {
                    "type": action_type,
                    "selector": action_payload.get("selector"),
                    "value": action_payload.get("value"),
                    "key": action_payload.get("key"),
                    "url": action_payload.get("url")
                }
                recorder.record_step(session_id, step_data)

                # Broadcast live node to AgentDashboard
                broadcast_live_node(action_payload)
            except Exception as err:
                logger.error(f"[LiveRecorder] Error in user action callback: {err}")

        try:
            await page.expose_binding("__hyperflow_record_action", on_user_action)
        except Exception:
            pass  # Already exposed on this page

        # 3. Inject recorder script into page and on future navigations
        try:
            await page.add_init_script(RECORDER_INJECT_JS)
            await page.evaluate(RECORDER_INJECT_JS)
        except Exception as e:
            logger.warning(f"[LiveRecorder] Script injection notice: {e}")

        # 4. If live recording is requested, keep session open while page is active
        is_live = data.get("live", True)
        if is_live:
            logger.info(f"[LiveRecorder] Live recording started on session '{session_id}'. Interact with browser...")
            max_duration = int(data.get("recordTime", 300))  # 5 minutes default
            elapsed = 0.0
            while not page.is_closed() and elapsed < max_duration:
                await asyncio.sleep(0.5)
                elapsed += 0.5
                if int(elapsed) % 4 == 0:
                    try:
                        await page.evaluate(RECORDER_INJECT_JS)
                    except Exception:
                        pass

        # 5. Compile and return complete generated script and captured steps
        script = recorder.get_session_script(session_id, is_async=True)
        steps = recorder.get_session_steps(session_id)
        logger.info(f"[LiveRecorder] Recording finished. Total steps captured: {len(steps)}")

        return {
            "session_id": session_id,
            "script": script,
            "step_count": len(steps),
            "steps": steps,
            "auto_generated_nodes": steps
        }
