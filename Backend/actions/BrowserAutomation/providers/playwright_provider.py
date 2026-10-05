"""
Playwright Browser Automation Provider — v3
Full toolkit: all Playwright actions + smart selector support.
Uses a PERSISTENT real Chrome session per session_id.
The browser stays open between nodes so logins/cookies are preserved.
"""
from ..session_manager import run_on_session, close_session


def _get_opts(data: dict) -> dict:
    """Extract session options from node data."""
    return {
        '_channel':       data.get('channel', 'chrome'),
        '_user_data_dir': data.get('userDataDir', ''),
    }


# ─────────────────────────────────────────────────────────────────────────────
# Action coroutines — each receives the SHARED page object
# ─────────────────────────────────────────────────────────────────────────────

async def _smart_locate(page, selector: str, timeout: int = 10000) -> str:
    """
    Intelligently wait and locate an element with multi-strategy semantic fallback.
    Resolves position changes, dynamic IDs, label-bound inputs, aria-labels, placeholders, and test IDs.
    """
    if not selector:
        raise ValueError("Selector is empty.")

    selector = selector.strip()

    # If selector has comma separated alternatives e.g. "label:has-text("Email") ~ input, label:has-text("Email") input"
    sub_selectors = [s.strip() for s in selector.split(',') if s.strip()]

    # 1. Try Primary Selectors
    for s in sub_selectors:
        try:
            await page.wait_for_selector(s, timeout=min(timeout, 3000))
            return s
        except Exception:
            pass

    # 2. Derive Resilient Candidates if primary selector timed out
    import re
    candidates = []

    label_match = re.search(r':has-text\("([^"]+)"\)', selector)
    if label_match:
        lbl = label_match.group(1).replace('*', '').strip()
        candidates.append(f'label:has-text("{lbl}") ~ input')
        candidates.append(f'label:has-text("{lbl}") input')
        candidates.append(f'label:has-text("{lbl}") + input')
        candidates.append(f'button:has-text("{lbl}")')
        candidates.append(f'a:has-text("{lbl}")')
        candidates.append(f'input[type="submit"][value="{lbl}" i]')
        candidates.append(f'input[value="{lbl}" i]')
        candidates.append(f'[placeholder*="{lbl}" i]')
        candidates.append(f'[aria-label*="{lbl}" i]')
        candidates.append(f'input[name*="{lbl.lower()}"]')
        candidates.append(f'text="{lbl}"')

    place_match = re.search(r'\[placeholder\*?="([^"]+)"\]', selector)
    if place_match:
        p_val = place_match.group(1).strip()
        candidates.append(f'[placeholder*="{p_val}" i]')
        candidates.append(f'label:has-text("{p_val}") ~ input')

    aria_match = re.search(r'\[aria-label\*?="([^"]+)"\]', selector)
    if aria_match:
        a_val = aria_match.group(1).strip()
        candidates.append(f'[aria-label*="{a_val}" i]')

    name_match = re.search(r'\[name\*?="([^"]+)"\]', selector)
    if name_match:
        n_val = name_match.group(1).strip()
        candidates.append(f'input[name*="{n_val}"]')

    test_match = re.search(r'\[data-testid\*?="([^"]+)"\]', selector)
    if test_match:
        t_val = test_match.group(1).strip()
        candidates.append(f'[data-testid="{t_val}"]')

    for cand in candidates:
        try:
            print(f"  [Browser SmartFallback] Primary failed, using semantic candidate: '{cand}'")
            await page.wait_for_selector(cand, timeout=3000)
            return cand
        except Exception:
            continue

    # Final attempt on original selector
    await page.wait_for_selector(selector, timeout=timeout)
    return selector


async def _navigate(page, data):
    url = data['url']
    wait_until = data.get('waitUntil', 'domcontentloaded')
    print(f"  [Browser] Navigating to: {url}")
    await page.goto(url, wait_until=wait_until, timeout=30000)
    return {'title': await page.title(), 'url': page.url}


async def _click(page, data):
    raw_selector = data.get('selector', '')
    button = data.get('button', 'left')      # left | right | middle
    click_count = int(data.get('clickCount', 1))
    print(f"  [Browser] Clicking: {raw_selector}")
    try:
        selector = await _smart_locate(page, raw_selector, timeout=10000)
        try:
            await page.click(selector, button=button, click_count=click_count, timeout=5000)
        except Exception:
            # Fallback to force click
            try:
                await page.click(selector, button=button, click_count=click_count, force=True, timeout=3000)
            except Exception:
                # Fallback to JS click
                print(f"  [Browser] Normal click failed, using JS click for: {selector}")
                await page.eval_on_selector(selector, "el => el.click()")
    except Exception as e:
        if 'send' in raw_selector.lower() or 'submit' in raw_selector.lower():
            await page.keyboard.press('Enter')
        else:
            raise e
    await page.wait_for_timeout(800)
    return {'clicked': raw_selector, 'page_after': await page.title()}


async def _double_click(page, data):
    raw_selector = data.get('selector', '')
    print(f"  [Browser] Double-clicking: {raw_selector}")
    selector = await _smart_locate(page, raw_selector, timeout=10000)
    await page.dblclick(selector)
    await page.wait_for_timeout(600)
    return {'double_clicked': raw_selector}


async def _right_click(page, data):
    raw_selector = data.get('selector', '')
    print(f"  [Browser] Right-clicking: {raw_selector}")
    selector = await _smart_locate(page, raw_selector, timeout=10000)
    await page.click(selector, button='right')
    await page.wait_for_timeout(400)
    return {'right_clicked': raw_selector}


async def _fill(page, data):
    import json
    raw_selector = data.get('selector', '')
    value = data.get('value', '')
    if isinstance(value, (dict, list)):
        value = json.dumps(value)
    else:
        value = str(value)
    print(f"  [Browser] Filling '{raw_selector}' with: '{value}'")
    selector = await _smart_locate(page, raw_selector, timeout=10000)
    await page.click(selector)
    await page.wait_for_timeout(300)
    await page.fill(selector, value)
    return {'filled': raw_selector, 'with': value}


async def _type_slowly(page, data):
    """Type text character by character (simulates real human typing)."""
    raw_selector = data.get('selector', '')
    value = str(data.get('value', ''))
    delay = int(data.get('delay', 80))
    print(f"  [Browser] Typing slowly in '{raw_selector}'")
    selector = await _smart_locate(page, raw_selector, timeout=10000)
    await page.click(selector)
    await page.type(selector, value, delay=delay)
    return {'typed': raw_selector, 'value': value}


async def _clear_and_fill(page, data):
    """Select-all then fill — useful for inputs that ignore .fill()."""
    raw_selector = data.get('selector', '')
    value = str(data.get('value', ''))
    print(f"  [Browser] Clear+fill '{raw_selector}'")
    selector = await _smart_locate(page, raw_selector, timeout=10000)
    await page.triple_click(selector)
    await page.keyboard.press('Control+a')
    await page.keyboard.press('Delete')
    await page.type(selector, value, delay=50)
    return {'cleared_and_filled': raw_selector, 'value': value}


async def _press(page, data):
    key = data.get('key', 'Enter')
    raw_selector = data.get('selector', '')
    print(f"  [Browser] Pressing key: {key}")
    if raw_selector:
        selector = await _smart_locate(page, raw_selector, timeout=8000)
        await page.press(selector, key)
    else:
        await page.keyboard.press(key)
    await page.wait_for_timeout(500)
    return {'pressed': key, 'on': raw_selector or 'page'}


async def _key_combination(page, data):
    """Press a key combination like Ctrl+C, Ctrl+Shift+I, Alt+F4."""
    keys = data.get('keys', 'Control+c')
    print(f"  [Browser] Key combination: {keys}")
    await page.keyboard.press(keys)
    await page.wait_for_timeout(300)
    return {'keys': keys}


async def _extract_text(page, data):
    selector = data.get('selector', 'body')
    print(f"  [Browser] Extracting text from: {selector}")
    await page.wait_for_selector(selector, timeout=10000)
    texts = await page.eval_on_selector_all(
        selector, 'els => els.map(el => el.innerText).join("\\n\\n")'
    )
    if len(texts) > 8000:
        texts = texts[:8000] + '...(truncated)'
    return {'text': texts, 'selector': selector, 'char_count': len(texts)}


async def _extract_html(page, data):
    """Get the innerHTML of a matched element."""
    selector = data.get('selector', 'body')
    print(f"  [Browser] Extracting HTML from: {selector}")
    await page.wait_for_selector(selector, timeout=10000)
    html = await page.inner_html(selector)
    if len(html) > 8000:
        html = html[:8000] + '...(truncated)'
    return {'html': html, 'selector': selector}


async def _extract_all_links(page, data):
    """Collect all <a href> links from the page or a container selector."""
    selector = data.get('selector', 'a')
    print(f"  [Browser] Extracting all links matching: {selector}")
    links = await page.evaluate(f"""
        () => {{
            return Array.from(document.querySelectorAll('{selector}')).map(a => ({{
                text: a.innerText.trim(),
                href: a.href
            }}));
        }}
    """)
    return {'links': links, 'count': len(links)}


async def _extract_table(page, data):
    selector = data.get('selector', 'table')
    print(f"  [Browser] Extracting table: {selector}")
    rows = await page.evaluate(f"""
        () => {{
            const table = document.querySelector('{selector}');
            if (!table) return [];
            return Array.from(table.querySelectorAll('tr')).map(tr =>
                Array.from(tr.querySelectorAll('td, th')).map(td => td.innerText.trim())
            );
        }}
    """)
    return {'rows': rows, 'count': len(rows)}


async def _extract_list(page, data):
    """Extract all items from a list/repeated element."""
    selector = data.get('selector', 'li')
    attribute = data.get('attribute', '')
    print(f"  [Browser] Extracting list: {selector}")
    if attribute:
        js_code = f"els => els.map(el => el.getAttribute('{attribute}'))"
    else:
        js_code = "els => els.map(el => el.innerText.trim())"
        
    items = await page.eval_on_selector_all(selector, js_code)
    return {'items': items, 'count': len(items)}


async def _screenshot(page, data):
    import base64
    save_path = data.get('savePath', 'screenshot.png')
    full_page = str(data.get('fullPage', 'true')).lower() != 'false'
    selector = data.get('selector', '')
    print(f"  [Browser] Taking screenshot -> {save_path}")
    if selector:
        el = await page.wait_for_selector(selector, timeout=8000)
        shot = await el.screenshot(path=save_path)
    else:
        shot = await page.screenshot(full_page=full_page, path=save_path)
    b64 = base64.b64encode(shot).decode()
    return {'saved_to': save_path, 'full_page': full_page, 'base64': b64}


async def _wait(page, data):
    selector = data.get('selector', '')
    timeout = int(data.get('timeout', 15000))
    state = data.get('state', 'visible')  # visible | hidden | attached | detached
    print(f"  [Browser] Waiting for '{selector}' to be {state} (timeout: {timeout}ms)")
    await page.wait_for_selector(selector, timeout=timeout, state=state)
    try:
        text = await page.inner_text(selector)
    except Exception:
        text = ''
    return {'found': True, 'selector': selector, 'state': state, 'text': text[:500]}


async def _wait_for_url(page, data):
    """Wait until the page URL matches a pattern."""
    url_pattern = data.get('urlPattern', '')
    timeout = int(data.get('timeout', 15000))
    print(f"  [Browser] Waiting for URL matching: {url_pattern}")
    await page.wait_for_url(url_pattern, timeout=timeout)
    return {'current_url': page.url}


async def _wait_for_load(page, data):
    """Wait for the page to reach a specific load state."""
    state = data.get('state', 'networkidle')  # load | domcontentloaded | networkidle
    timeout = int(data.get('timeout', 15000))
    print(f"  [Browser] Waiting for load state: {state}")
    await page.wait_for_load_state(state, timeout=timeout)
    return {'load_state': state, 'url': page.url}


async def _dropdown(page, data):
    selector = data.get('selector', '')
    value = data.get('value', '')
    label = data.get('label', '')
    index = data.get('index', None)
    print(f"  [Browser] Selecting dropdown: {selector}")
    await page.wait_for_selector(selector, timeout=8000)
    if label:
        await page.select_option(selector, label=label)
    elif index is not None:
        await page.select_option(selector, index=int(index))
    else:
        await page.select_option(selector, value)
    return {'selected_value': value or label, 'in': selector}


async def _hover(page, data):
    selector = data.get('selector', '')
    print(f"  [Browser] Hovering: {selector}")
    await page.wait_for_selector(selector, timeout=8000)
    await page.hover(selector)
    await page.wait_for_timeout(400)
    return {'hovered': selector}


async def _scroll(page, data):
    """Scroll the page or a specific element."""
    selector = data.get('selector', '')
    x = int(data.get('scrollX', 0))
    y = int(data.get('scrollY', 800))
    print(f"  [Browser] Scrolling by ({x}, {y}) on '{selector or 'window'}'")
    if selector:
        await page.eval_on_selector(selector, f'el => el.scrollBy({x}, {y})')
    else:
        await page.evaluate(f'window.scrollBy({x}, {y})')
    await page.wait_for_timeout(400)
    return {'scrolled': {'x': x, 'y': y}, 'on': selector or 'window'}


async def _scroll_to_element(page, data):
    """Scroll until an element is in view."""
    selector = data.get('selector', '')
    print(f"  [Browser] Scrolling to element: {selector}")
    await page.wait_for_selector(selector, timeout=10000)
    await page.eval_on_selector(selector, 'el => el.scrollIntoView({behavior:"smooth", block:"center"})')
    await page.wait_for_timeout(500)
    return {'scrolled_to': selector}


async def _drag_and_drop(page, data):
    source = data.get('sourceSelector', '')
    target = data.get('targetSelector', '')
    print(f"  [Browser] Drag {source} -> {target}")
    await page.drag_and_drop(source, target)
    await page.wait_for_timeout(600)
    return {'dragged': source, 'dropped_on': target}


async def _file_upload(page, data):
    """Set files on a file input element."""
    selector = data.get('selector', 'input[type=file]')
    file_path = data.get('filePath', '')
    print(f"  [Browser] Uploading file '{file_path}' to {selector}")
    await page.wait_for_selector(selector, timeout=8000)
    await page.set_input_files(selector, file_path)
    return {'uploaded': file_path, 'to': selector}


async def _check_uncheck(page, data):
    """Check or uncheck a checkbox/radio button."""
    selector = data.get('selector', '')
    action = data.get('action', 'check')  # check | uncheck
    print(f"  [Browser] {action.capitalize()}: {selector}")
    await page.wait_for_selector(selector, timeout=8000)
    if action == 'check':
        await page.check(selector)
    else:
        await page.uncheck(selector)
    return {'action': action, 'on': selector}


async def _focus(page, data):
    selector = data.get('selector', '')
    print(f"  [Browser] Focusing: {selector}")
    await page.wait_for_selector(selector, timeout=8000)
    await page.focus(selector)
    return {'focused': selector}


async def _execute_js(page, data):
    js_code = data.get('jsCode', 'return document.title')
    print(f"  [Browser] Executing JS")
    result = await page.evaluate(f'() => {{ {js_code} }}')
    return {'result': str(result) if result is not None else 'null'}


async def _get_attribute(page, data):
    selector = data.get('selector', '')
    attribute = data.get('attribute', 'href')
    print(f"  [Browser] Getting attribute '{attribute}' from: {selector}")
    await page.wait_for_selector(selector, timeout=8000)
    value = await page.get_attribute(selector, attribute)
    return {'attribute': attribute, 'value': value, 'selector': selector}


async def _get_all_attributes(page, data):
    """Get a specific attribute from ALL matching elements."""
    selector = data.get('selector', 'a')
    attribute = data.get('attribute', 'href')
    print(f"  [Browser] Getting '{attribute}' from all: {selector}")
    values = await page.eval_on_selector_all(
        selector, f'els => els.map(el => el.getAttribute("{attribute}"))'
    )
    return {'values': values, 'count': len(values), 'attribute': attribute}


async def _submit_form(page, data):
    import json
    fields_raw = data.get('fields', '{}')
    try:
        fields = json.loads(fields_raw) if isinstance(fields_raw, str) else fields_raw
    except Exception:
        fields = {}
    submit_selector = data.get('submitSelector', '[type=submit]')
    for selector, value in fields.items():
        await page.wait_for_selector(selector, timeout=8000)
        await page.fill(selector, str(value))
    await page.click(submit_selector)
    await page.wait_for_timeout(2000)
    return {'submitted': True, 'redirected_to': page.url, 'title': await page.title()}


async def _get_page_info(page, data):
    """Get title, URL, viewport size, cookies, and meta tags."""
    print(f"  [Browser] Getting full page info")
    title = await page.title()
    url = page.url
    cookies = await page.context.cookies()
    viewport = page.viewport_size
    meta = await page.evaluate("""
        () => {
            const metas = {};
            document.querySelectorAll('meta[name],meta[property]').forEach(m => {
                const key = m.getAttribute('name') || m.getAttribute('property');
                metas[key] = m.getAttribute('content');
            });
            return metas;
        }
    """)
    return {
        'title': title, 'url': url,
        'viewport': viewport,
        'cookies_count': len(cookies),
        'meta': meta
    }


async def _get_cookies(page, data):
    """Return all cookies for the current session."""
    cookies = await page.context.cookies()
    return {'cookies': cookies, 'count': len(cookies)}


async def _set_cookie(page, data):
    name = data.get('name', '')
    value = data.get('value', '')
    domain = data.get('domain', '')
    path = data.get('path', '/')
    print(f"  [Browser] Setting cookie: {name}={value}")
    await page.context.add_cookies([{
        'name': name, 'value': value,
        'domain': domain or page.url.split('/')[2],
        'path': path
    }])
    return {'set_cookie': name, 'value': value}


async def _clear_cookies(page, data):
    print(f"  [Browser] Clearing all cookies")
    await page.context.clear_cookies()
    return {'cleared': True}


async def _new_tab(page, data):
    """Open a new tab and switch to it."""
    url = data.get('url', 'about:blank')
    print(f"  [Browser] Opening new tab: {url}")
    new_page = await page.context.new_page()
    if url and url != 'about:blank':
        await new_page.goto(url, wait_until='domcontentloaded', timeout=20000)
    return {'new_tab_url': new_page.url, 'title': await new_page.title()}


async def _go_back(page, data):
    print(f"  [Browser] Going back")
    await page.go_back(timeout=10000)
    await page.wait_for_timeout(800)
    return {'url': page.url, 'title': await page.title()}


async def _go_forward(page, data):
    print(f"  [Browser] Going forward")
    await page.go_forward(timeout=10000)
    await page.wait_for_timeout(800)
    return {'url': page.url, 'title': await page.title()}


async def _reload(page, data):
    print(f"  [Browser] Reloading page")
    await page.reload(timeout=15000)
    return {'url': page.url, 'title': await page.title()}


async def _handle_dialog(page, data):
    """Accept or dismiss an alert/confirm/prompt dialog."""
    action = data.get('action', 'accept')   # accept | dismiss
    prompt_text = data.get('promptText', '')
    print(f"  [Browser] Handling dialog: {action}")

    dialog_info = {}

    async def handler(dialog):
        dialog_info['type'] = dialog.type
        dialog_info['message'] = dialog.message
        if action == 'accept':
            await dialog.accept(prompt_text if prompt_text else None)
        else:
            await dialog.dismiss()

    page.once('dialog', handler)
    await page.wait_for_timeout(3000)
    return {'handled_dialog': dialog_info or {'action': action}}


async def _intercept_request(page, data):
    """Block or log network requests matching a URL pattern."""
    pattern = data.get('urlPattern', '**/*.png')
    block = str(data.get('block', 'false')).lower() == 'true'
    captured = []
    print(f"  [Browser] Intercepting requests matching: {pattern}")
    await page.route(pattern, lambda route: (
        route.abort() if block else (captured.append(route.request.url), route.continue_())
    ))
    await page.wait_for_timeout(2000)
    return {'intercepted': captured, 'blocked': block}


async def _emulate_device(page, data):
    """Emulate a mobile device viewport and user-agent."""
    device_name = data.get('device', 'iPhone 12')
    print(f"  [Browser] Emulating device: {device_name}")
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        device = p.devices.get(device_name, {})
    if device:
        await page.set_viewport_size(device['viewport'])
        await page.set_extra_http_headers({'User-Agent': device.get('user_agent', '')})
    return {'emulating': device_name}


async def _set_viewport(page, data):
    width = int(data.get('width', 1280))
    height = int(data.get('height', 720))
    print(f"  [Browser] Setting viewport: {width}x{height}")
    await page.set_viewport_size({'width': width, 'height': height})
    return {'viewport': {'width': width, 'height': height}}


async def _wait_for_response(page, data):
    """Wait for a specific network response."""
    url_pattern = data.get('urlPattern', '')
    timeout = int(data.get('timeout', 15000))
    print(f"  [Browser] Waiting for network response: {url_pattern}")
    response = await page.wait_for_response(url_pattern, timeout=timeout)
    return {
        'url': response.url,
        'status': response.status,
        'ok': response.ok
    }


async def _count_elements(page, data):
    """Count how many elements match a selector."""
    selector = data.get('selector', 'div')
    print(f"  [Browser] Counting elements: {selector}")
    count = await page.eval_on_selector_all(selector, 'els => els.length')
    return {'selector': selector, 'count': count}


async def _element_exists(page, data):
    """Check if an element is present in the DOM (non-blocking)."""
    selector = data.get('selector', '')
    print(f"  [Browser] Checking if element exists: {selector}")
    el = page.locator(selector)
    count = await el.count()
    return {'exists': count > 0, 'count': count, 'selector': selector}


async def _highlight_element(page, data):
    """Flash a red border around an element (useful for debugging flows)."""
    selector = data.get('selector', '')
    duration_ms = int(data.get('duration', 1500))
    print(f"  [Browser] Highlighting: {selector}")
    await page.wait_for_selector(selector, timeout=8000)
    await page.eval_on_selector(selector, f"""
        el => {{
            const orig = el.style.outline;
            el.style.outline = '3px solid red';
            setTimeout(() => el.style.outline = orig, {duration_ms});
        }}
    """)
    await page.wait_for_timeout(duration_ms + 100)
    return {'highlighted': selector}


async def _close_session_action(page, data):
    return {'closed': True}


# ─────────────────────────────────────────────────────────────────────────────
# Dispatcher map
# ─────────────────────────────────────────────────────────────────────────────
ACTION_MAP = {
    # Navigation
    'browser_navigate':          _navigate,
    'browser_go_back':           _go_back,
    'browser_go_forward':        _go_forward,
    'browser_reload':            _reload,
    'browser_new_tab':           _new_tab,
    # Click variants
    'browser_click':             _click,
    'browser_double_click':      _double_click,
    'browser_right_click':       _right_click,
    # Input
    'browser_fill':              _fill,
    'browser_type_slowly':       _type_slowly,
    'browser_clear_fill':        _clear_and_fill,
    'browser_press':             _press,
    'browser_key_combination':   _key_combination,
    'browser_file_upload':       _file_upload,
    'browser_check':             _check_uncheck,
    'browser_focus':             _focus,
    'browser_dropdown':          _dropdown,
    # Extract data
    'browser_extract_text':      _extract_text,
    'browser_extract_html':      _extract_html,
    'browser_extract_table':     _extract_table,
    'browser_extract_list':      _extract_list,
    'browser_extract_links':     _extract_all_links,
    'browser_get_attribute':     _get_attribute,
    'browser_get_all_attributes':_get_all_attributes,
    # Wait / assertion
    'browser_wait':              _wait,
    'browser_wait_for_url':      _wait_for_url,
    'browser_wait_for_load':     _wait_for_load,
    'browser_wait_for_response': _wait_for_response,
    'browser_element_exists':    _element_exists,
    'browser_count_elements':    _count_elements,
    # Scroll / interact
    'browser_hover':             _hover,
    'browser_scroll':            _scroll,
    'browser_scroll_to':         _scroll_to_element,
    'browser_drag_drop':         _drag_and_drop,
    # Page state
    'browser_screenshot':        _screenshot,
    'browser_execute_js':        _execute_js,
    'browser_page_info':         _get_page_info,
    'browser_submit_form':       _submit_form,
    'browser_handle_dialog':     _handle_dialog,
    'browser_highlight':         _highlight_element,
    # Viewport / emulation
    'browser_set_viewport':      _set_viewport,
    'browser_emulate_device':    _emulate_device,
    # Cookies
    'browser_get_cookies':       _get_cookies,
    'browser_set_cookie':        _set_cookie,
    'browser_clear_cookies':     _clear_cookies,
    # Network
    'browser_intercept_request': _intercept_request,
    # Session
    'browser_close':             _close_session_action,
}


def execute_playwright(node_data: dict) -> dict:
    node_type = node_data.get('type')
    session_id = node_data.get('sessionId') or 'global_session'

    action_fn = ACTION_MAP.get(node_type)
    if not action_fn:
        return {'error': f'Unknown browser action: {node_type}'}

    if node_type == 'browser_close':
        close_session(session_id)
        return {'success': True, 'output': {'closed': session_id}}

    opts = _get_opts(node_data)
    try:
        print(f"  [Browser Provider] Starting '{node_type}' on session '{session_id}'")
        result = run_on_session(session_id, action_fn, node_data, **opts)
        print(f"  [Browser Provider] [SUCCESS] Action completed.")
        return {'success': True, 'output': result}
    except Exception as e:
        print(f"  [Browser Provider] [ERROR] Action failed: {str(e)}")
        return {'error': f'Browser action [{node_type}] failed: {str(e)}'}
