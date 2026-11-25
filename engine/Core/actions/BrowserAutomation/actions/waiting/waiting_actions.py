"""
Waiting & Assertion Actions
"""
from ..base import BaseBrowserAction
from typing import Dict, Any


class WaitAction(BaseBrowserAction):
    action_type = "browser_wait"
    category = "Waiting"
    description = "Waits for an element to appear in DOM, or pauses execution for duration."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        raw_sel = data.get("selector", "")
        timeout = int(data.get("timeout", 10000))

        if raw_sel:
            selector = await self.resolve_selector(page, data, timeout=timeout)
            state = data.get("state", "visible")  # attached | visible | hidden | detached
            await page.wait_for_selector(selector, state=state, timeout=timeout)
            return {"waited_for": selector, "state": state}
        else:
            duration = float(data.get("duration", 2))
            await page.wait_for_timeout(int(duration * 1000))
            return {"waited_ms": int(duration * 1000)}


class WaitForTextAction(BaseBrowserAction):
    action_type = "browser_wait_for_text"
    category = "Waiting"
    description = "Waits until specified text appears on the page."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        text = str(data.get("text") or data.get("value") or "").strip()
        timeout = int(data.get("timeout", 10000))
        if not text:
            raise ValueError("Text is required for wait_for_text")
        await page.get_by_text(text).first.wait_for(state="visible", timeout=timeout)
        return {"waited_for_text": text}


class WaitForUrlAction(BaseBrowserAction):
    action_type = "browser_wait_for_url"
    category = "Waiting"
    description = "Waits until current browser URL matches pattern or regex."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        target_url = (data.get("url") or data.get("value") or "").strip()
        timeout = int(data.get("timeout", 15000))
        pattern = f"*{target_url}*" if not target_url.startswith("http") else target_url
        await page.wait_for_url(pattern, timeout=timeout)
        return {"matched_url": page.url}


class WaitForLoadAction(BaseBrowserAction):
    action_type = "browser_wait_for_load"
    category = "Waiting"
    description = "Waits for page load state (load, domcontentloaded, or networkidle)."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        state = data.get("state", "domcontentloaded")  # load | domcontentloaded | networkidle
        timeout = int(data.get("timeout", 30000))
        await page.wait_for_load_state(state, timeout=timeout)
        return {"load_state": state, "url": page.url}


class WaitForNetworkAction(BaseBrowserAction):
    action_type = "browser_wait_network"
    category = "Waiting"
    description = "Waits for a specific network response or until network becomes idle."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        pattern = data.get("urlPattern") or data.get("pattern") or ""
        timeout = int(data.get("timeout", 15000))
        if pattern:
            response = await page.wait_for_response(lambda r: pattern in r.url, timeout=timeout)
            return {"response_url": response.url, "status": response.status}
        else:
            await page.wait_for_load_state("networkidle", timeout=timeout)
            return {"network_idle": True}


class ElementExistsAction(BaseBrowserAction):
    action_type = "browser_element_exists"
    category = "Waiting"
    description = "Checks whether element exists in page DOM without throwing error."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        raw_sel = data.get("selector", "")
        if not raw_sel:
            return {"exists": False, "selector": ""}
        try:
            selector = await self.resolve_selector(page, data, timeout=3000)
            count = await page.locator(selector).count()
            return {"exists": count > 0, "count": count, "selector": selector}
        except Exception:
            return {"exists": False, "count": 0, "selector": raw_sel}


class CountElementsAction(BaseBrowserAction):
    action_type = "browser_count_elements"
    category = "Waiting"
    description = "Counts the number of elements matching the selector."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        raw_sel = data.get("selector", "")
        if not raw_sel:
            return {"count": 0, "selector": ""}
        count = await page.locator(raw_sel).count()
        return {"count": count, "selector": raw_sel}
