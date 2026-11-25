"""
Keyboard & Input Actions
"""
from ..base import BaseBrowserAction
from typing import Dict, Any


class FillAction(BaseBrowserAction):
    action_type = "browser_fill"
    category = "Keyboard"
    description = "Fills input or textarea with text value."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        value = str(self.extract_value(data, "value"))
        await page.click(selector)
        await page.wait_for_timeout(200)
        await page.fill(selector, value)
        return {"filled": selector, "value": value}


class TypeSlowlyAction(BaseBrowserAction):
    action_type = "browser_type_slowly"
    category = "Keyboard"
    description = "Types text keystroke by keystroke with human-like delay."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        value = str(self.extract_value(data, "value"))
        delay = int(data.get("delay", 80))
        await page.click(selector)
        # Use type or press_sequentially
        try:
            await page.locator(selector).press_sequentially(value, delay=delay)
        except Exception:
            await page.type(selector, value, delay=delay)
        return {"typed_slowly": selector, "value": value, "delay_ms": delay}


class ClearFillAction(BaseBrowserAction):
    action_type = "browser_clear_fill"
    category = "Keyboard"
    description = "Selects all existing text, deletes it, and fills the new value."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        value = str(self.extract_value(data, "value"))
        await page.click(selector)
        await page.keyboard.press("ControlOrMeta+a")
        await page.keyboard.press("Backspace")
        await page.fill(selector, value)
        return {"cleared_and_filled": selector, "value": value}


class PressKeyAction(BaseBrowserAction):
    action_type = "browser_press"
    category = "Keyboard"
    description = "Presses a single keyboard key (Enter, Tab, Escape, etc.)."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        key = data.get("key", "Enter")
        raw_sel = data.get("selector", "")
        if raw_sel:
            selector = await self.resolve_selector(page, data)
            await page.press(selector, key)
        else:
            await page.keyboard.press(key)
        await page.wait_for_timeout(300)
        return {"pressed": key, "on": raw_sel or "page"}


class KeyCombinationAction(BaseBrowserAction):
    action_type = "browser_key_combination"
    category = "Keyboard"
    description = "Presses modifier key combinations like Control+c, Control+v, Alt+F4."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        keys = data.get("keys", "Control+c")
        await page.keyboard.press(keys)
        await page.wait_for_timeout(300)
        return {"keys_pressed": keys}


class FocusAction(BaseBrowserAction):
    action_type = "browser_focus"
    category = "Keyboard"
    description = "Focuses an element in the DOM."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        await page.focus(selector)
        return {"focused": selector}
