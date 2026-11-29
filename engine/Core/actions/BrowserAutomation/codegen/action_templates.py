"""Modular Playwright snippet templates grouped by action category."""
import json
from datetime import datetime
from typing import Any, Dict
from .locator_formatter import LocatorFormatter


class ActionCodeTemplates:
    """Generates clean single-step Playwright Python code snippets."""

    @classmethod
    def generate_snippet(cls, action_type: str, data: Dict[str, Any], is_async: bool = True) -> str:
        p = "await " if is_async else ""
        sel = data.get("selector") or ""
        val = data.get("value") or ""
        url = data.get("url") or val or ""
        loc = LocatorFormatter.format_locator(sel)
        comment = data.get("label") or action_type

        # Navigation
        if action_type in ("browser_navigate", "browser_open", "navigate"):
            if url and not url.startswith(("http://", "https://", "file://", "about:")):
                url = "https://" + url
            wait_until = data.get("waitUntil", "domcontentloaded")
            return f'# Navigate to {url}\n{p}page.goto("{url}", wait_until="{wait_until}")'
        if action_type in ("browser_reload", "reload"):
            return f"# Reload page\n{p}page.reload()"
        if action_type in ("browser_go_back", "go_back"):
            return f"# Go back\n{p}page.go_back()"
        if action_type in ("browser_go_forward", "go_forward"):
            return f"# Go forward\n{p}page.go_forward()"
        if action_type in ("browser_new_tab", "new_tab"):
            return f'# Open new tab\npage = {p}context.new_page()\n{p}page.goto("{data.get("url", "about:blank")}")'
        if action_type in ("browser_close_tab", "close_tab"):
            return f"# Close active tab\n{p}page.close()"
        if action_type in ("browser_switch_tab", "switch_tab"):
            idx = data.get("tabIndex", 0)
            return f"# Switch to tab {idx}\npage = context.pages[{idx}]\n{p}page.bring_to_front()"

        # Mouse
        if action_type in ("browser_click", "click"):
            btn = data.get("button", "left")
            cnt = int(data.get("clickCount", 1))
            opts = ([f'button="{btn}"'] if btn != "left" else []) + ([f"click_count={cnt}"] if cnt > 1 else [])
            return f'# Click ({comment})\n{p}{loc}.click({", ".join(opts)})'
        if action_type in ("browser_double_click", "double_click"):
            return f"# Double click\n{p}{loc}.dblclick()"
        if action_type in ("browser_right_click", "right_click"):
            return f'# Right click\n{p}{loc}.click(button="right")'
        if action_type in ("browser_hover", "hover"):
            return f"# Hover\n{p}{loc}.hover()"
        if action_type in ("browser_drag_drop", "browser_drag", "drag_drop"):
            tgt = LocatorFormatter.format_locator(data.get("target") or data.get("targetSelector") or "")
            return f"# Drag and drop\n{p}{loc}.drag_to({tgt})"

        # Keyboard & Input
        if action_type in ("browser_fill", "fill"):
            esc = str(val).replace('"', '\\"').replace("\n", "\\n")
            return f'# Fill ({comment})\n{p}{loc}.fill("{esc}")'
        if action_type in ("browser_type_slowly", "type_slowly"):
            esc = str(val).replace('"', '\\"').replace("\n", "\\n")
            return f'# Type slowly\n{p}{loc}.press_sequentially("{esc}", delay={int(data.get("delay", 80))})'
        if action_type in ("browser_clear_fill", "clear_fill"):
            esc = str(val).replace('"', '\\"').replace("\n", "\\n")
            return f'# Clear and fill\n{p}{loc}.click()\n{p}{loc}.fill("")\n{p}{loc}.fill("{esc}")'
        if action_type in ("browser_press", "press"):
            key = data.get("key", "Enter")
            return f'# Press "{key}"\n{p}{loc}.press("{key}")' if sel else f'# Press "{key}"\n{p}page.keyboard.press("{key}")'
        if action_type in ("browser_key_combination", "key_combination"):
            keys = data.get("keys") or data.get("key") or "Control+c"
            return f'# Key combo "{keys}"\n{p}page.keyboard.press("{keys}")'
        if action_type in ("browser_focus", "focus"):
            return f"# Focus element\n{p}{loc}.focus()"

        # Selection & Forms
        if action_type in ("browser_dropdown", "dropdown", "select_option"):
            opt_val = data.get("option") or val or ""
            return f'# Select option\n{p}{loc}.select_option("{opt_val}")'
        if action_type in ("browser_check", "check"):
            method = "check()" if data.get("action", "check") == "check" else "uncheck()"
            return f"# Toggle checkbox\n{p}{loc}.{method}"
        if action_type in ("browser_radio", "radio"):
            return f"# Check radio\n{p}{loc}.check()"
        if action_type in ("browser_file_upload", "file_upload"):
            fp = data.get("filePath") or data.get("file") or val or ""
            return f'# Upload file\n{p}{loc}.set_input_files(r"{fp}")'
        if action_type in ("browser_submit_form", "form_submit", "submit_form"):
            return f'# Submit form\n{p}{loc}.evaluate("el => el.requestSubmit ? el.requestSubmit() : el.submit()")'

        # Extraction
        if action_type in ("browser_extract_text", "browser_get_text", "extract_text"):
            return f"# Extract text\ntext = {p}{loc}.inner_text()"
        if action_type in ("browser_extract_html", "browser_get_html", "extract_html"):
            return f"# Extract HTML\nhtml = {p}{loc}.inner_html()"
        if action_type in ("browser_get_attribute", "get_attribute"):
            return f'# Get attribute\nattr_val = {p}{loc}.get_attribute("{data.get("attribute", "href")}")'
        if action_type in ("browser_extract_table", "extract_table"):
            return f'# Extract table\nrows = {p}{loc}.evaluate("el => Array.from(el.querySelectorAll(\'tr\')).map(tr => Array.from(tr.querySelectorAll(\'th,td\')).map(c => c.innerText.trim()))")'

        # Waits & Scrolling & Media
        if action_type in ("browser_wait", "browser_wait_element", "wait"):
            if sel:
                return f'# Wait for visible\n{p}{loc}.wait_for(state="visible", timeout={int(data.get("timeout", 10000))})'
            return f'# Wait\n{p}page.wait_for_timeout({int(float(data.get("duration", 2)) * 1000)})'
        if action_type in ("browser_wait_for_url", "wait_for_url"):
            return f'# Wait for URL\n{p}page.wait_for_url("*{url}*")'
        if action_type in ("browser_wait_for_load", "wait_for_load"):
            return f'# Wait for load state\n{p}page.wait_for_load_state("{data.get("state", "load")}")'
        if action_type in ("browser_scroll", "scroll"):
            return f'# Scroll\n{p}page.evaluate("window.scrollBy({int(data.get("x", 0))}, {int(data.get("y", 500))})")'
        if action_type in ("browser_scroll_to", "scroll_to"):
            return f"# Scroll into view\n{p}{loc}.scroll_into_view_if_needed()"
        if action_type in ("browser_screenshot", "screenshot"):
            path = data.get("path") or f'screenshot_{datetime.now().strftime("%Y%m%d_%H%M%S")}.png'
            return f'# Screenshot\n{p}{loc}.screenshot(path=r"{path}")' if sel else f'# Screenshot\n{p}page.screenshot(path=r"{path}", full_page={bool(data.get("fullPage", False))})'

        # Assertions
        if action_type in ("assert_visible", "expect_visible"):
            return f"# Assert visible\n{p}expect({loc}).to_be_visible()"
        if action_type in ("assert_text", "expect_text"):
            return f'# Assert text\n{p}expect({loc}).to_contain_text("{data.get("expected", "")}")'

        if action_type in ("browser_close", "close_session"):
            return f"# Close session\n{p}page.close()\n{p}context.close()"

        return f"# Action: {action_type}\n# Params: {json.dumps(data, default=str)}"
