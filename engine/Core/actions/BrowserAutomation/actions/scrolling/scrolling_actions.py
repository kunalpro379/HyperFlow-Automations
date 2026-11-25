"""
Scrolling & Viewport Navigation Actions
"""
from ..base import BaseBrowserAction
from typing import Dict, Any


class ScrollAction(BaseBrowserAction):
    action_type = "browser_scroll"
    category = "Scrolling"
    description = "Scrolls the page by X and Y pixel offsets."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        x = int(data.get("x", 0))
        y = int(data.get("y", 600))
        await page.evaluate(f"window.scrollBy({x}, {y})")
        await page.wait_for_timeout(300)
        scroll_pos = await page.evaluate("() => ({ x: window.scrollX, y: window.scrollY })")
        return {"scrolled_by": {"x": x, "y": y}, "current_position": scroll_pos}


class ScrollToAction(BaseBrowserAction):
    action_type = "browser_scroll_to"
    category = "Scrolling"
    description = "Scrolls an element into view."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        await page.locator(selector).scroll_into_view_if_needed()
        await page.wait_for_timeout(300)
        return {"scrolled_to": selector}


class InfiniteScrollAction(BaseBrowserAction):
    action_type = "browser_infinite_scroll"
    category = "Scrolling"
    description = "Scrolls down repetitively to trigger infinite dynamic content loading."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        rounds = int(data.get("rounds", 3))
        delay = float(data.get("delay", 1.0))
        scroll_positions = []

        for r in range(rounds):
            await page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
            await page.wait_for_timeout(int(delay * 1000))
            pos = await page.evaluate("() => document.body.scrollHeight")
            scroll_positions.append(pos)

        return {"rounds": rounds, "heights": scroll_positions}
