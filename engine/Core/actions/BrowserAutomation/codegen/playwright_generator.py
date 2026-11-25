"""
Playwright Code Generator & Session Recorder
Converts browser actions into clean, idiomatic Playwright Python & TypeScript code.
Maintains session history so that any sequence of performed actions can be exported
as a complete, executable Playwright automation script.
"""
import json
import threading
from typing import Dict, Any, List, Optional
from datetime import datetime


class PlaywrightCodeGenerator:
    """
    Generates clean Playwright code snippets for all browser automation actions.
    Supports both Async Python (default) and Sync Python, as well as TypeScript.
    """

    @staticmethod
    def _format_selector(selector: str) -> str:
        """Formats a selector string into a clean Playwright locator expression."""
        if not selector:
            return "page"
        selector = selector.strip()

        # Check for role locator pattern: role=button[name="Submit"]
        if selector.startswith("role="):
            role_part = selector[5:]
            if "[" in role_part and role_part.endswith("]"):
                role_type, rest = role_part.split("[", 1)
                attr_name = rest[:-1]
                if attr_name.startswith('name="') and attr_name.endswith('"'):
                    acc_name = attr_name[6:-1]
                    return f'page.get_by_role("{role_type}", name="{acc_name}")'
            return f'page.get_by_role("{role_part}")'

        # Check for placeholder pattern: [placeholder="..."] or input[placeholder="..."]
        if 'placeholder="' in selector:
            import re
            m = re.search(r'placeholder="([^"]+)"', selector)
            if m:
                return f'page.get_by_placeholder("{m.group(1)}")'

        # Check for text pattern: text="..." or :text("...")
        if selector.startswith('text="') and selector.endswith('"'):
            txt = selector[6:-1]
            return f'page.get_by_text("{txt}")'

        # Check for test-id pattern: [data-testid="..."]
        if 'data-testid="' in selector:
            import re
            m = re.search(r'data-testid="([^"]+)"', selector)
            if m:
                return f'page.get_by_test_id("{m.group(1)}")'

        # Standard locator
        escaped_selector = selector.replace('"', '\\"')
        return f'page.locator("{escaped_selector}")'

    @classmethod
    def generate_snippet(cls, action_type: str, data: Dict[str, Any], is_async: bool = True) -> str:
        """
        Generates a standalone code line or block for a single action.
        """
        prefix = "await " if is_async else ""
        selector = data.get("selector") or ""
        value = data.get("value") or ""
        url = data.get("url") or data.get("value") or ""
        locator = cls._format_selector(selector)
        comment = data.get("label") or action_type

        # ── Navigation ────────────────────────────────────────────────────────────
        if action_type in ("browser_navigate", "navigate"):
            if not url.startswith(("http://", "https://", "file://", "about:")):
                url = "https://" + url
            wait_until = data.get("waitUntil", "domcontentloaded")
            return f'# Navigate to {url}\n{prefix}page.goto("{url}", wait_until="{wait_until}")'

        elif action_type in ("browser_reload", "reload"):
            return f'# Reload page\n{prefix}page.reload()'

        elif action_type in ("browser_go_back", "go_back"):
            return f'# Go back to previous page\n{prefix}page.go_back()'

        elif action_type in ("browser_go_forward", "go_forward"):
            return f'# Go forward\n{prefix}page.go_forward()'

        elif action_type in ("browser_new_tab", "new_tab"):
            new_url = data.get("url", "about:blank")
            return f'# Open new browser tab\npage = {prefix}context.new_page()\n{prefix}page.goto("{new_url}")'

        elif action_type in ("browser_close_tab", "close_tab"):
            return f'# Close active tab\n{prefix}page.close()'

        elif action_type in ("browser_switch_tab", "switch_tab"):
            tab_index = data.get("tabIndex", 0)
            return f'# Switch to tab index {tab_index}\npage = context.pages[{tab_index}]\n{prefix}page.bring_to_front()'

        # ── Mouse Actions ─────────────────────────────────────────────────────────
        elif action_type in ("browser_click", "click"):
            button = data.get("button", "left")
            click_count = int(data.get("clickCount", 1))
            opts = []
            if button != "left":
                opts.append(f'button="{button}"')
            if click_count > 1:
                opts.append(f"click_count={click_count}")
            opt_str = f', {", ".join(opts)}' if opts else ""
            return f'# Click element ({comment})\n{prefix}{locator}.click({opt_str.lstrip(", ")})'

        elif action_type in ("browser_double_click", "double_click"):
            return f'# Double click element\n{prefix}{locator}.dblclick()'

        elif action_type in ("browser_right_click", "right_click"):
            return f'# Right click element\n{prefix}{locator}.click(button="right")'

        elif action_type in ("browser_hover", "hover"):
            return f'# Hover over element\n{prefix}{locator}.hover()'

        elif action_type in ("browser_mouse_down", "mouse_down"):
            return f'# Mouse down\n{prefix}{locator}.dispatch_event("mousedown")'

        elif action_type in ("browser_mouse_up", "mouse_up"):
            return f'# Mouse up\n{prefix}{locator}.dispatch_event("mouseup")'

        elif action_type in ("browser_mouse_move", "mouse_move"):
            x = data.get("x", 0)
            y = data.get("y", 0)
            return f'# Move mouse to coordinates ({x}, {y})\n{prefix}page.mouse.move({x}, {y})'

        elif action_type in ("browser_drag_drop", "browser_drag", "drag_drop"):
            target_selector = data.get("target") or data.get("targetSelector") or ""
            target_loc = cls._format_selector(target_selector)
            return f'# Drag {selector} and drop onto {target_selector}\n{prefix}{locator}.drag_to({target_loc})'

        # ── Keyboard & Input ──────────────────────────────────────────────────────
        elif action_type in ("browser_fill", "fill"):
            val_escaped = str(value).replace('"', '\\"').replace("\n", "\\n")
            return f'# Fill input field\n{prefix}{locator}.fill("{val_escaped}")'

        elif action_type in ("browser_type_slowly", "type_slowly"):
            val_escaped = str(value).replace('"', '\\"').replace("\n", "\\n")
            delay = int(data.get("delay", 80))
            return f'# Type slowly like human (delay={delay}ms)\n{prefix}{locator}.press_sequentially("{val_escaped}", delay={delay})'

        elif action_type in ("browser_clear_fill", "clear_fill"):
            val_escaped = str(value).replace('"', '\\"').replace("\n", "\\n")
            return (
                f'# Clear existing value and fill\n'
                f'{prefix}{locator}.click()\n'
                f'{prefix}page.keyboard.press("ControlOrMeta+a")\n'
                f'{prefix}page.keyboard.press("Backspace")\n'
                f'{prefix}{locator}.fill("{val_escaped}")'
            )

        elif action_type in ("browser_press", "press"):
            key = data.get("key", "Enter")
            if selector:
                return f'# Press key "{key}" on element\n{prefix}{locator}.press("{key}")'
            return f'# Press keyboard key "{key}"\n{prefix}page.keyboard.press("{key}")'

        elif action_type in ("browser_key_combination", "key_combination"):
            keys = data.get("keys", "Control+c")
            return f'# Press key combination "{keys}"\n{prefix}page.keyboard.press("{keys}")'

        elif action_type in ("browser_focus", "focus"):
            return f'# Focus element\n{prefix}{locator}.focus()'

        # ── Selection & Forms ─────────────────────────────────────────────────────
        elif action_type in ("browser_dropdown", "dropdown", "select_option"):
            opt_val = data.get("option") or data.get("value") or ""
            return f'# Select option "{opt_val}" from dropdown\n{prefix}{locator}.select_option("{opt_val}")'

        elif action_type in ("browser_check", "check"):
            action = data.get("action", "check")
            method = "check()" if action == "check" else "uncheck()"
            return f'# {action.capitalize()} checkbox/radio\n{prefix}{locator}.{method}'

        elif action_type in ("browser_radio", "radio"):
            return f'# Select radio option\n{prefix}{locator}.check()'

        elif action_type in ("browser_file_upload", "file_upload"):
            filepath = data.get("filePath") or data.get("file") or data.get("value") or ""
            return f'# Upload file "{filepath}"\n{prefix}{locator}.set_input_files(r"{filepath}")'

        elif action_type in ("browser_slider", "slider"):
            slider_val = data.get("value", 50)
            return (
                f'# Set range slider to {slider_val}\n'
                f'{prefix}{locator}.evaluate("el => {{ el.value = {slider_val}; el.dispatchEvent(new Event(\'input\', {{ bubbles: true }})); }}")'
            )

        # ── Extraction ────────────────────────────────────────────────────────────
        elif action_type in ("browser_extract_text", "browser_get_text", "extract_text"):
            return f'# Extract text content\ntext = {prefix}{locator}.inner_text()\nprint(f"Extracted text: {{text}}")'

        elif action_type in ("browser_extract_html", "browser_get_html", "extract_html"):
            return f'# Extract inner HTML\nhtml = {prefix}{locator}.inner_html()'

        elif action_type in ("browser_get_attribute", "get_attribute"):
            attr_name = data.get("attribute", "href")
            return f'# Extract attribute "{attr_name}"\nattr_val = {prefix}{locator}.get_attribute("{attr_name}")'

        elif action_type in ("browser_get_all_attributes", "get_all_attributes"):
            return f'# Extract all element attributes\nattrs = {prefix}{locator}.evaluate("el => Object.fromEntries(Array.from(el.attributes).map(a => [a.name, a.value]))")'

        elif action_type in ("browser_extract_table", "extract_table"):
            return (
                f'# Extract tabular data from {selector}\n'
                f'rows = {prefix}{locator}.evaluate("""el => {{\n'
                f'    const tableRows = Array.from(el.querySelectorAll("tr"));\n'
                f'    return tableRows.map(tr => Array.from(tr.querySelectorAll("th, td")).map(c => c.innerText.trim()));\n'
                f'}}""")'
            )

        elif action_type in ("browser_extract_list", "extract_list"):
            return (
                f'# Extract list items from {selector}\n'
                f'items = {prefix}{locator}.evaluate("el => Array.from(el.querySelectorAll(\'li\')).map(li => li.innerText.trim())")'
            )

        elif action_type in ("browser_extract_links", "extract_links"):
            return (
                f'# Extract all links\n'
                f'links = {prefix}page.evaluate("""() => Array.from(document.querySelectorAll("a[href]")).map(a => ({{ text: a.innerText.trim(), href: a.href }}))""")'
            )

        elif action_type in ("browser_page_info", "page_info", "browser_get_title", "browser_get_url"):
            return f'# Get page URL and title\nurl = page.url\ntitle = {prefix}page.title()'

        # ── Waiting & Assertions ──────────────────────────────────────────────────
        elif action_type in ("browser_wait", "browser_wait_element", "wait"):
            timeout_ms = int(data.get("timeout", 10000))
            if selector:
                return f'# Wait for element to become visible\n{prefix}{locator}.wait_for(state="visible", timeout={timeout_ms})'
            duration_sec = float(data.get("duration", 2))
            return f'# Pause execution for {duration_sec}s\n{prefix}page.wait_for_timeout({int(duration_sec * 1000)})'

        elif action_type in ("browser_wait_for_text", "wait_for_text"):
            target_text = data.get("text") or data.get("value") or ""
            return f'# Wait for text "{target_text}" to appear\n{prefix}page.get_by_text("{target_text}").wait_for(state="visible")'

        elif action_type in ("browser_wait_for_url", "wait_for_url"):
            target_url = data.get("url") or data.get("value") or ""
            return f'# Wait until URL matches "{target_url}"\n{prefix}page.wait_for_url("*{target_url}*")'

        elif action_type in ("browser_wait_for_load", "wait_for_load"):
            state = data.get("state", "load")  # load | domcontentloaded | networkidle
            return f'# Wait for load state "{state}"\n{prefix}page.wait_for_load_state("{state}")'

        elif action_type in ("browser_wait_network", "browser_wait_for_response", "wait_for_response"):
            url_pattern = data.get("urlPattern") or data.get("pattern") or ""
            return f'# Wait for network response matching "{url_pattern}"\n{prefix}page.wait_for_response(lambda r: "{url_pattern}" in r.url and r.status == 200)'

        elif action_type in ("browser_element_exists", "element_exists"):
            return f'# Check if element exists in DOM\nis_present = {prefix}{locator}.count() > 0'

        elif action_type in ("browser_count_elements", "count_elements"):
            return f'# Count matching elements\nelement_count = {prefix}{locator}.count()'

        # ── Scrolling ─────────────────────────────────────────────────────────────
        elif action_type in ("browser_scroll", "scroll"):
            x = int(data.get("x", 0))
            y = int(data.get("y", 500))
            return f'# Scroll page by ({x}, {y}) pixels\n{prefix}page.evaluate("window.scrollBy({x}, {y})")'

        elif action_type in ("browser_scroll_to", "scroll_to"):
            return f'# Scroll element into viewport view\n{prefix}{locator}.scroll_into_view_if_needed()'

        elif action_type in ("browser_infinite_scroll", "infinite_scroll"):
            rounds = int(data.get("rounds", 3))
            return (
                f'# Infinite scroll down ({rounds} iterations)\n'
                f'for _ in range({rounds}):\n'
                f'    {prefix}page.evaluate("window.scrollTo(0, document.body.scrollHeight)")\n'
                f'    {prefix}page.wait_for_timeout(1000)'
            )

        # ── Dialogs & Alerts ──────────────────────────────────────────────────────
        elif action_type in ("browser_handle_dialog", "browser_alert", "handle_dialog"):
            dlg_action = data.get("action", "accept")  # accept | dismiss
            prompt_text = data.get("promptText", "")
            if prompt_text:
                return (
                    f'# Handle dialog prompt with text: "{prompt_text}"\n'
                    f'page.once("dialog", lambda dialog: dialog.accept("{prompt_text}"))'
                )
            return (
                f'# Handle browser {dlg_action}\n'
                f'page.once("dialog", lambda dialog: dialog.{dlg_action}())'
            )

        # ── Cookies & Storage ─────────────────────────────────────────────────────
        elif action_type in ("browser_get_cookies", "get_cookies"):
            return f'# Retrieve browser cookies\ncookies = {prefix}context.cookies()'

        elif action_type in ("browser_set_cookie", "set_cookie"):
            c_name = data.get("name", "session")
            c_val = data.get("value", "")
            c_domain = data.get("domain", "")
            return f'# Set cookie\n{prefix}context.add_cookies([{{ "name": "{c_name}", "value": "{c_val}", "domain": "{c_domain}", "path": "/" }}])'

        elif action_type in ("browser_clear_cookies", "clear_cookies"):
            return f'# Clear all browser cookies\n{prefix}context.clear_cookies()'

        elif action_type in ("browser_local_storage_get", "browser_local_storage_set", "local_storage_get", "local_storage_set", "local_storage"):
            op = data.get("operation") or data.get("action") or ("set" if "set" in action_type else "get")
            key = data.get("key", "")
            val = str(data.get("value", "")).replace("'", "\\'")
            if op == "set":
                return f'# Set localStorage item "{key}"\n{prefix}page.evaluate("localStorage.setItem(\'{key}\', \'{val}\')")'
            elif op == "clear":
                return '# Clear localStorage\n' + prefix + 'page.evaluate("localStorage.clear()")'
            elif key:
                return f'# Get localStorage item "{key}"\nval = {prefix}page.evaluate("localStorage.getItem(\'{key}\')")'
            return '# Dump all localStorage items\nitems = ' + prefix + 'page.evaluate("() => Object.fromEntries(Object.entries(localStorage))")'

        # ── Media (Screenshot, PDF) ───────────────────────────────────────────────
        elif action_type in ("browser_screenshot", "screenshot"):
            path = data.get("path") or f'screenshot_{datetime.now().strftime("%Y%m%d_%H%M%S")}.png'
            full_page = data.get("fullPage", False)
            if selector:
                return f'# Capture element screenshot\n{prefix}{locator}.screenshot(path=r"{path}")'
            return f'# Capture page screenshot (full_page={full_page})\n{prefix}page.screenshot(path=r"{path}", full_page={full_page})'

        elif action_type in ("browser_pdf", "pdf"):
            path = data.get("path") or f'export_{datetime.now().strftime("%Y%m%d_%H%M%S")}.pdf'
            return f'# Export page to PDF\n{prefix}page.pdf(path=r"{path}", format="A4")'

        # ── Custom JS & Device Emulation ──────────────────────────────────────────
        elif action_type in ("browser_execute_js", "browser_eval", "execute_js"):
            script = data.get("script") or data.get("value") or "() => document.title"
            return f'# Execute custom JavaScript\njs_result = {prefix}page.evaluate("""{script}""")'

        elif action_type in ("browser_highlight", "highlight"):
            return f'# Visually highlight element\n{prefix}{locator}.highlight()'

        elif action_type in ("browser_set_viewport", "set_viewport"):
            width = int(data.get("width", 1920))
            height = int(data.get("height", 1080))
            return f'# Set browser viewport resolution\n{prefix}page.set_viewport_size({{ "width": {width}, "height": {height} }})'

        elif action_type in ("browser_emulate_device", "emulate_device"):
            device = data.get("device", "iPhone 13")
            return f'# Emulate device: {device}\n# (Pass playwright.devices["{device}"] into browser.new_context)'

        elif action_type in ("browser_switch_frame", "switch_frame"):
            frame_selector = data.get("frameSelector") or data.get("selector") or "iframe"
            return f'# Switch context to iframe\nframe = page.frame_locator("{frame_selector}")'

        elif action_type in ("browser_alert_accept", "alert_accept"):
            return '# Auto-accept the next alert/confirm dialog\npage.once("dialog", lambda dialog: dialog.accept())'

        elif action_type in ("browser_alert_dismiss", "alert_dismiss"):
            return '# Auto-dismiss the next alert/confirm dialog\npage.once("dialog", lambda dialog: dialog.dismiss())'

        elif action_type in ("browser_session_storage", "session_storage"):
            op = data.get("operation") or data.get("action") or "get"
            key = data.get("key", "")
            val = str(data.get("value", "")).replace("'", "\\'")
            if op == "set":
                return f'# Set sessionStorage item "{key}"\n{prefix}page.evaluate("sessionStorage.setItem(\'{key}\', \'{val}\')")'
            elif op == "clear":
                return '# Clear sessionStorage\n' + prefix + 'page.evaluate("sessionStorage.clear()")'
            elif key:
                return f'# Get sessionStorage item "{key}"\nval = {prefix}page.evaluate("sessionStorage.getItem(\'{key}\')")'
            return '# Dump all sessionStorage items\nitems = ' + prefix + 'page.evaluate("() => Object.fromEntries(Object.entries(sessionStorage))")'

        # ── Network Interception & Mocking ───────────────────────────────────────
        elif action_type in ("browser_intercept_request", "intercept_request"):
            url_pattern = data.get("urlPattern") or data.get("pattern") or "**/*"
            action = data.get("action", "abort").lower()
            verb = "abort" if action == "abort" else "continue_"
            return (
                f'# Intercept requests matching "{url_pattern}" -> {action}\n'
                f'async def _route_handler(route):\n'
                f'    await route.{verb}()\n'
                f'{prefix}page.route("{url_pattern}", _route_handler)'
            )

        elif action_type in ("browser_mock_response", "mock_response"):
            url_pattern = data.get("urlPattern") or data.get("pattern") or ""
            status = int(data.get("status", 200))
            body = data.get("body", {})
            body_str = json.dumps(body) if isinstance(body, (dict, list)) else str(body)
            ctype = "application/json" if isinstance(body, (dict, list)) else "text/html"
            return (
                f'# Mock response for "{url_pattern}" (status {status})\n'
                f'async def _mock_handler(route):\n'
                f'    await route.fulfill(status={status}, content_type="{ctype}", body={json.dumps(body_str)})\n'
                f'{prefix}page.route("{url_pattern}", _mock_handler)'
            )

        # ── Forms & Session ──────────────────────────────────────────────────────
        elif action_type in ("browser_submit_form", "submit_form"):
            return (
                f'# Submit form via {selector or "form"}\n'
                f'{prefix}{locator}.evaluate("el => el.dispatchEvent(new Event(\'submit\', {{ bubbles: true }})) || el.submit()")\n'
                f'{prefix}page.wait_for_timeout(600)'
            )

        elif action_type in ("browser_close", "close_session"):
            return '# Close browser session\n' + prefix + 'page.close()\n' + prefix + 'await context.close()'


        # ── Frames ────────────────────────────────────────────────────────────
        elif action_type in ("switch_to_frame_index", "frame_by_index"):
            idx = data.get("index", 0)
            return f'# Switch to frame index {idx}\nframe = page.frames[{idx}]'

        elif action_type in ("switch_to_frame_name", "frame_by_name"):
            name = data.get("name", "")
            return f'# Switch to frame named "{name}"\nframe = page.frame(name="{name}")'

        elif action_type in ("switch_to_frame_selector", "frame_by_selector"):
            return f'# Switch to frame locator\nframe = page.frame_locator("{selector}")'

        elif action_type in ("switch_to_main_frame", "main_frame"):
            return '# Switch back to main page context\npage = page.main_frame'

        elif action_type in ("get_frame_count", "frame_count"):
            return '# Get count of all frames on page\nframe_count = len(page.frames)'

        # ── Assertions ────────────────────────────────────────────────────────
        elif action_type in ("assert_text", "expect_text"):
            expected = data.get("expected", "")
            exact = data.get("exact", False)
            if exact:
                return f'# Assert exact text\nfrom playwright.async_api import expect\n{prefix}expect({locator}).to_have_text("{expected}")'
            return f'# Assert text contains\nfrom playwright.async_api import expect\n{prefix}expect({locator}).to_contain_text("{expected}")'

        elif action_type in ("assert_visible", "expect_visible"):
            return f'# Assert element is visible\nfrom playwright.async_api import expect\n{prefix}expect({locator}).to_be_visible()'

        elif action_type in ("assert_hidden", "expect_hidden"):
            return f'# Assert element is hidden\nfrom playwright.async_api import expect\n{prefix}expect({locator}).to_be_hidden()'

        elif action_type in ("assert_enabled", "expect_enabled"):
            return f'# Assert element is enabled\nfrom playwright.async_api import expect\n{prefix}expect({locator}).to_be_enabled()'

        elif action_type in ("assert_checked", "expect_checked"):
            return f'# Assert checkbox/radio is checked\nfrom playwright.async_api import expect\n{prefix}expect({locator}).to_be_checked()'

        elif action_type in ("assert_attribute", "expect_attribute"):
            attr_name = data.get("name") or data.get("attribute", "")
            expected = data.get("expected", "")
            return f'# Assert attribute "{attr_name}"\nfrom playwright.async_api import expect\n{prefix}expect({locator}).to_have_attribute("{attr_name}", "{expected}")'

        elif action_type in ("assert_count", "expect_count"):
            count = data.get("expected", 1)
            return f'# Assert element count\nfrom playwright.async_api import expect\n{prefix}expect({locator}).to_have_count({count})'

        elif action_type in ("assert_url", "expect_url"):
            expected = data.get("expected") or data.get("url", "")
            return f'# Assert current URL\nfrom playwright.async_api import expect\n{prefix}expect(page).to_have_url("{expected}")'

        elif action_type in ("assert_title", "expect_title"):
            expected = data.get("expected") or data.get("title", "")
            return f'# Assert page title\nfrom playwright.async_api import expect\n{prefix}expect(page).to_have_title("{expected}")'

        # ── Touch & Mobile ────────────────────────────────────────────────────
        elif action_type in ("tap", "touch_tap"):
            x = data.get("x", 0)
            y = data.get("y", 0)
            if x or y:
                return f'# Touch tap element at offset\n{prefix}{locator}.tap(position={{"x": {x}, "y": {y}}})'
            return f'# Touch tap element\n{prefix}{locator}.tap()'

        elif action_type in ("swipe", "touch_swipe"):
            x1, y1 = data.get("x1", 0), data.get("y1", 0)
            x2, y2 = data.get("x2", 100), data.get("y2", 100)
            return f'# Swipe gesture\n{prefix}page.mouse.move({x1}, {y1})\n{prefix}page.mouse.down()\n{prefix}page.mouse.move({x2}, {y2}, steps=10)\n{prefix}page.mouse.up()'

        elif action_type in ("pinch", "touch_pinch"):
            delta = data.get("deltaY", 100)
            return f'# Pinch gesture\n{prefix}page.mouse.wheel(0, {delta})'

        elif action_type in ("long_press", "touch_long_press"):
            delay = data.get("delay", 1000)
            return f'# Long press element ({delay}ms)\n{prefix}{locator}.click(delay={delay})'

        elif action_type in ("touch_scroll",):
            dist = data.get("distance", 300)
            return f'# Touch scroll {dist}px\n{prefix}page.mouse.wheel(0, {dist})'

        # ── Clipboard ─────────────────────────────────────────────────────────
        elif action_type in ("copy_to_clipboard", "clipboard_copy"):
            txt = (data.get("text") or value).replace('"', '\\"')
            return f'# Copy text to clipboard\n{prefix}page.evaluate("navigator.clipboard.writeText(\'{txt}\')")'

        elif action_type in ("paste_from_clipboard", "clipboard_paste"):
            return f'# Paste from clipboard\n{prefix}{locator}.focus()\n{prefix}page.keyboard.press("ControlOrMeta+V")'

        elif action_type in ("get_clipboard", "clipboard_get"):
            return f'# Read clipboard text\nclipboard_text = {prefix}page.evaluate("() => navigator.clipboard.readText()")'

        elif action_type in ("clear_clipboard", "clipboard_clear"):
            return f'# Clear clipboard\n{prefix}page.evaluate("() => navigator.clipboard.writeText(\'\')")'

        # ── Console ───────────────────────────────────────────────────────────
        elif action_type in ("get_console_logs", "console_logs"):
            return '# Console logs are captured via page.on("console", ...)'

        elif action_type in ("clear_console", "console_clear"):
            return f'# Clear browser console\n{prefix}page.evaluate("() => console.clear()")'

        elif action_type in ("inject_console_listener", "console_listen"):
            return '# Inject console listener\npage.on("console", lambda msg: print(f"[{msg.type}] {msg.text}"))'

        elif action_type in ("evaluate_expression", "eval_expr"):
            expr = (data.get("expression") or value).replace('"', '\\"')
            return f'# Evaluate JavaScript expression\nresult = {prefix}page.evaluate("{expr}")'

        # ── Downloads ─────────────────────────────────────────────────────────
        elif action_type in ("wait_for_download", "download_wait"):
            save_path = data.get("path") or "downloaded_file.bin"
            return (
                f'# Wait for download triggered by click\n'
                f'async with page.expect_download() as download_info:\n'
                f'    {prefix}{locator}.click()\n'
                f'download = await download_info.value\n'
                f'await download.save_as("{save_path}")'
            )

        elif action_type in ("set_download_dir", "download_dir"):
            dir_path = data.get("dir", "./downloads")
            return f'# Downloads directory configured: {dir_path}'

        elif action_type in ("get_downloads", "download_list"):
            return '# Retrieve downloaded files list from session history'

        # ── Accessibility ─────────────────────────────────────────────────────
        elif action_type in ("get_aria_label", "aria_label"):
            return f'# Get aria-label\naria_label = {prefix}{locator}.get_attribute("aria-label")'

        elif action_type in ("get_role", "aria_role"):
            return f'# Get ARIA role\nrole = {prefix}{locator}.get_attribute("role")'

        elif action_type in ("check_focusable", "is_focusable"):
            return f'# Check if element is focusable\nis_focusable = {prefix}{locator}.evaluate("el => el.tabIndex >= 0")'

        elif action_type in ("get_accessible_name", "accessible_name"):
            return f'# Get accessible name\nacc_name = {prefix}{locator}.evaluate("el => el.accessibleName || el.innerText || el.getAttribute(\'aria-label\')")'

        elif action_type in ("get_tab_index", "tab_index"):
            return f'# Get tabindex\ntab_index = {prefix}{locator}.evaluate("el => el.tabIndex")'

        elif action_type in ("get_all_aria_attributes", "aria_attributes"):
            return f'# Get all ARIA attributes\naria_attrs = {prefix}{locator}.evaluate("el => Array.from(el.attributes).filter(a => a.name.startsWith(\'aria-\')).reduce((o, a) => Object.assign(o, {{[a.name]: a.value}}), {{}})")'

        elif action_type in ("browser_record", "record_codegen"):
            session_id = data.get("sessionId") or data.get("session_id") or "global_session"
            return f'# Export recorded Playwright script for session "{session_id}"\n# Use GET /browser/session/{session_id}/script or SessionCodeRecorder().get_session_script("{session_id}")'

        # ── Default Fallback ──────────────────────────────────────────────────────
        return f'# Action: {action_type}\n# Params: {json.dumps(data)}'

    @classmethod
    def generate_full_script(
        cls,
        steps: List[Dict[str, Any]],
        browser_type: str = "chromium",
        channel: str = "chrome",
        headless: bool = False,
        slow_mo: int = 80,
        user_data_dir: Optional[str] = None,
        is_async: bool = True
    ) -> str:
        """
        Generates a complete, ready-to-run Playwright automation script (.py).
        """
        lines = []

        if is_async:
            lines.append('"""')
            lines.append("Automated Playwright Script — Generated by Hyperflow Engine")
            lines.append(f"Generated at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
            lines.append(f"Total Actions: {len(steps)}")
            lines.append('"""')
            lines.append("import asyncio")
            lines.append("from playwright.async_api import async_playwright\n")
            lines.append("async def run():")
            lines.append("    async with async_playwright() as pw:")

            if user_data_dir:
                lines.append(f"        # Launch persistent context with profile")
                lines.append(f"        context = await pw.{browser_type}.launch_persistent_context(")
                lines.append(f'            user_data_dir=r"{user_data_dir}",')
                lines.append(f"            channel='{channel}',")
                lines.append(f"            headless={headless},")
                lines.append(f"            slow_mo={slow_mo},")
                lines.append("            args=['--disable-blink-features=AutomationControlled'],")
                lines.append("        )")
                lines.append("        page = context.pages[0] if context.pages else await context.new_page()")
            else:
                lines.append(f"        # Launch browser")
                lines.append(f"        browser = await pw.{browser_type}.launch(")
                lines.append(f"            headless={headless},")
                lines.append(f"            slow_mo={slow_mo},")
                lines.append("        )")
                lines.append("        context = await browser.new_context()")
                lines.append("        page = await context.new_page()")

            lines.append("\n        # ── Executing Workflow Actions ────────────────")
            for idx, step in enumerate(steps, 1):
                action_type = step.get("type", "browser_click")
                snippet = cls.generate_snippet(action_type, step, is_async=True)
                lines.append(f"\n        # Step {idx}: {step.get('label', action_type)}")
                for s_line in snippet.splitlines():
                    lines.append(f"        {s_line}")

            lines.append("\n        # ── Teardown ──────────────────────────────────")
            if user_data_dir:
                lines.append("        await context.close()")
            else:
                lines.append("        await context.close()")
                lines.append("        await browser.close()")
            lines.append("\nif __name__ == '__main__':")
            lines.append("    asyncio.run(run())")
        else:
            # Sync version
            lines.append('"""')
            lines.append("Automated Playwright Script (Sync) — Generated by Hyperflow Engine")
            lines.append(f"Generated at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
            lines.append('"""')
            lines.append("from playwright.sync_api import sync_playwright\n")
            lines.append("def run():")
            lines.append("    with sync_playwright() as pw:")
            lines.append(f"        browser = pw.{browser_type}.launch(headless={headless}, slow_mo={slow_mo})")
            lines.append("        context = browser.new_context()")
            lines.append("        page = context.new_page()")
            lines.append("\n        # ── Executing Workflow Actions ────────────────")
            for idx, step in enumerate(steps, 1):
                action_type = step.get("type", "browser_click")
                snippet = cls.generate_snippet(action_type, step, is_async=False)
                lines.append(f"\n        # Step {idx}: {step.get('label', action_type)}")
                for s_line in snippet.splitlines():
                    lines.append(f"        {s_line}")
            lines.append("\n        browser.close()")
            lines.append("\nif __name__ == '__main__':")
            lines.append("    run()")

        return "\n".join(lines)


class SessionCodeRecorder:
    """
    In-memory recorder that accumulates performed actions per session
    and dynamically produces current Playwright code on demand.
    """
    _instance = None
    _lock = threading.Lock()

    def __new__(cls):
        with cls._lock:
            if cls._instance is None:
                cls._instance = super(SessionCodeRecorder, cls).__new__(cls)
                cls._instance._sessions: Dict[str, List[Dict[str, Any]]] = {}
            return cls._instance

    def record_step(self, session_id: str, action_data: Dict[str, Any]) -> str:
        """Records an action step for the session and returns its generated code snippet."""
        with self._lock:
            if session_id not in self._sessions:
                self._sessions[session_id] = []
            self._sessions[session_id].append(action_data)

        action_type = action_data.get("type", "browser_click")
        return PlaywrightCodeGenerator.generate_snippet(action_type, action_data, is_async=True)

    def get_session_steps(self, session_id: str) -> List[Dict[str, Any]]:
        with self._lock:
            return list(self._sessions.get(session_id, []))

    def get_session_script(self, session_id: str, is_async: bool = True) -> str:
        steps = self.get_session_steps(session_id)
        return PlaywrightCodeGenerator.generate_full_script(steps, is_async=is_async)

    def clear_session(self, session_id: str):
        with self._lock:
            self._sessions.pop(session_id, None)
