"""
Mouse & Pointer Actions
"""
from ..base import BaseBrowserAction
from typing import Dict, Any


class ClickAction(BaseBrowserAction):
    action_type = "browser_click"
    category = "Mouse"
    description = "Clicks an element with smart locator fallback, force click, and JS click fallbacks."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        raw_selector = data.get("selector", "")
        button = data.get("button", "left")
        click_count = int(data.get("clickCount", 1))
        timeout = int(data.get("timeout", 10000))

        selector = await self.resolve_selector(page, data, timeout=timeout)
        try:
            await page.click(selector, button=button, click_count=click_count, timeout=5000)
        except Exception:
            try:
                # Fallback 1: Force click
                await page.click(selector, button=button, click_count=click_count, force=True, timeout=3000)
            except Exception:
                try:
                    # Fallback 2: JS eval click
                    await page.eval_on_selector(selector, "el => el.click()")
                except Exception as e:
                    # Fallback 3: Enter key if submit-like
                    if any(w in raw_selector.lower() for w in ("send", "submit", "enter", "search")):
                        await page.keyboard.press("Enter")
                    else:
                        raise e

        await page.wait_for_timeout(600)
        return {"clicked": selector, "button": button, "title_after": await page.title()}


class DoubleClickAction(BaseBrowserAction):
    action_type = "browser_double_click"
    category = "Mouse"
    description = "Double-clicks an element."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        await page.dblclick(selector)
        await page.wait_for_timeout(500)
        return {"double_clicked": selector}


class RightClickAction(BaseBrowserAction):
    action_type = "browser_right_click"
    category = "Mouse"
    description = "Right-clicks (context menu) an element."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        await page.click(selector, button="right")
        await page.wait_for_timeout(400)
        return {"right_clicked": selector}


class HoverAction(BaseBrowserAction):
    action_type = "browser_hover"
    category = "Mouse"
    description = "Hovers mouse pointer over an element."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        await page.hover(selector)
        await page.wait_for_timeout(400)
        return {"hovered": selector}


class MouseDownAction(BaseBrowserAction):
    action_type = "browser_mouse_down"
    category = "Mouse"
    description = "Triggers mouse down event on element or coordinate."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        if selector:
            await page.eval_on_selector(selector, "el => el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))")
        else:
            await page.mouse.down()
        return {"mouse_down": selector or "page"}


class MouseUpAction(BaseBrowserAction):
    action_type = "browser_mouse_up"
    category = "Mouse"
    description = "Triggers mouse up event on element or coordinate."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        if selector:
            await page.eval_on_selector(selector, "el => el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))")
        else:
            await page.mouse.up()
        return {"mouse_up": selector or "page"}


class MouseMoveAction(BaseBrowserAction):
    action_type = "browser_mouse_move"
    category = "Mouse"
    description = "Moves mouse cursor to specified coordinates."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        x = int(data.get("x", 0))
        y = int(data.get("y", 0))
        await page.mouse.move(x, y)
        return {"mouse_moved_to": {"x": x, "y": y}}


class DragDropAction(BaseBrowserAction):
    action_type = "browser_drag_drop"
    category = "Mouse"
    description = "Drags source element and drops it onto target element."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        source_sel = await self.resolve_selector(page, data)
        target_sel = data.get("target") or data.get("targetSelector") or ""
        if not target_sel:
            raise ValueError("Target selector is required for drag_drop")
        await page.drag_and_drop(source_sel, target_sel)
        await page.wait_for_timeout(500)
        return {"dragged": source_sel, "dropped_on": target_sel}
