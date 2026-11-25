"""
Form Selection & Input Controls Actions
"""
from ..base import BaseBrowserAction
from typing import Dict, Any


class DropdownAction(BaseBrowserAction):
    action_type = "browser_dropdown"
    category = "Selection"
    description = "Selects an option from a <select> dropdown by value, label, or index."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        option = data.get("option") or data.get("value") or ""
        selected = await page.select_option(selector, str(option))
        return {"selected_option": selected, "on": selector}


class CheckAction(BaseBrowserAction):
    action_type = "browser_check"
    category = "Selection"
    description = "Checks or unchecks a checkbox or radio button."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        action = data.get("action", "check").lower()
        if action == "uncheck":
            await page.uncheck(selector)
            checked = False
        else:
            await page.check(selector)
            checked = True
        return {"selector": selector, "checked": checked}


class RadioAction(BaseBrowserAction):
    action_type = "browser_radio"
    category = "Selection"
    description = "Selects a radio button."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        await page.check(selector)
        return {"radio_selected": selector}


class FileUploadAction(BaseBrowserAction):
    action_type = "browser_file_upload"
    category = "Selection"
    description = "Uploads one or more files to an input[type='file']."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        filepath = data.get("filePath") or data.get("file") or data.get("value") or ""
        if not filepath:
            raise ValueError("File path is required for file upload")
        await page.set_input_files(selector, filepath)
        return {"uploaded": filepath, "to": selector}


class SliderAction(BaseBrowserAction):
    action_type = "browser_slider"
    category = "Selection"
    description = "Sets the value of a range slider input."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        val = data.get("value", 50)
        await page.eval_on_selector(
            selector,
            f"el => {{ el.value = {val}; el.dispatchEvent(new Event('input', {{ bubbles: true }})); el.dispatchEvent(new Event('change', {{ bubbles: true }})); }}"
        )
        return {"slider_set": selector, "value": val}
