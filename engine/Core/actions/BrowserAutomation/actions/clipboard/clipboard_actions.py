"""
Clipboard Actions
Provides actions for reading from and writing to the system clipboard via the browser.
"""
from typing import Dict, Any
from ..base import BaseBrowserAction


class CopyToClipboardAction(BaseBrowserAction):
    action_type = "copy_to_clipboard"
    category = "clipboard"
    description = "Copy a given text value to the system clipboard."
    schema = {
        "value": {"type": "string", "description": "Text content to copy into the clipboard"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        value = str(self.extract_value(data, "value"))
        escaped = value.replace("'", "\\'").replace("\\", "\\\\")
        await page.evaluate(f"navigator.clipboard.writeText('{escaped}')")
        return {"success": True, "action": self.action_type, "value": value}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        value = data.get("value", "")
        escaped = value.replace("'", "\\'")
        return f"# Copy text to clipboard\n{prefix}page.evaluate(\"navigator.clipboard.writeText('{escaped}')\")"


class PasteFromClipboardAction(BaseBrowserAction):
    action_type = "paste_from_clipboard"
    category = "clipboard"
    description = "Paste the current clipboard contents into a focused element using keyboard shortcut."
    schema = {
        "selector": {"type": "string", "description": "Element selector to focus before pasting (CSS, XPath, aria-label, text, etc.)"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        if selector:
            await page.click(selector)
        await page.keyboard.press("ControlOrMeta+v")
        await page.wait_for_timeout(300)
        return {"success": True, "action": self.action_type, "selector": selector or "focused_element"}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        selector = data.get("selector", "")
        lines = []
        if selector:
            escaped = selector.replace('"', '\\"')
            lines.append(f'# Paste from clipboard into element')
            lines.append(f'{prefix}page.locator("{escaped}").click()')
        else:
            lines.append(f'# Paste from clipboard into currently focused element')
        lines.append(f'{prefix}page.keyboard.press("ControlOrMeta+v")')
        return "\n".join(lines)


class GetClipboardAction(BaseBrowserAction):
    action_type = "get_clipboard"
    category = "clipboard"
    description = "Read and return the current text content of the system clipboard."
    schema = {}

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        clipboard_text = await page.evaluate("navigator.clipboard.readText()")
        return {"success": True, "action": self.action_type, "clipboard_text": clipboard_text}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        return f'# Read current clipboard text\nclipboard_text = {prefix}page.evaluate("navigator.clipboard.readText()")'


class ClearClipboardAction(BaseBrowserAction):
    action_type = "clear_clipboard"
    category = "clipboard"
    description = "Clear the system clipboard by writing an empty string to it."
    schema = {}

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        await page.evaluate("navigator.clipboard.writeText('')")
        return {"success": True, "action": self.action_type}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        return f"# Clear clipboard\n{prefix}page.evaluate(\"navigator.clipboard.writeText('')\")"
