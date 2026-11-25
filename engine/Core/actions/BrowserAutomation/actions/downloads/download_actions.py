"""
Download Actions
Provides actions for handling, intercepting, and managing file downloads.
"""
from typing import Dict, Any
from ..base import BaseBrowserAction


class WaitForDownloadAction(BaseBrowserAction):
    action_type = "wait_for_download"
    category = "downloads"
    description = "Wait for a file download to start (triggered by a click/navigation) and capture its metadata."
    schema = {
        "selector": {"type": "string", "description": "Optional element selector to click to trigger the download"},
        "timeout": {"type": "integer", "description": "Maximum wait time in milliseconds (default: 30000)"},
        "save_path": {"type": "string", "description": "Optional file path to save the downloaded file"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        timeout = int(data.get("timeout", 30000))
        save_path = data.get("save_path", "")

        async with page.expect_download(timeout=timeout) as download_info:
            if selector:
                await page.click(selector)

        download = await download_info.value
        suggested_name = download.suggested_filename

        if save_path:
            await download.save_as(save_path)
            final_path = save_path
        else:
            final_path = await download.path()

        return {
            "success": True,
            "action": self.action_type,
            "filename": suggested_name,
            "saved_path": str(final_path) if final_path else None,
        }

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        selector = data.get("selector", "")
        timeout = data.get("timeout", 30000)
        save_path = data.get("save_path", "")
        lines = [f"# Wait for file download (timeout={timeout}ms)"]
        lines.append(f"async with page.expect_download(timeout={timeout}) as _dl:")
        if selector:
            escaped = selector.replace('"', '\\"')
            lines.append(f'    {prefix}page.locator("{escaped}").click()')
        else:
            lines.append(f"    pass  # Trigger download action here")
        lines.append(f"download = {prefix}_dl.value")
        if save_path:
            escaped_path = save_path.replace("\\", "\\\\")
            lines.append(f'{prefix}download.save_as(r"{escaped_path}")')
        else:
            lines.append(f"download_path = {prefix}download.path()")
        return "\n".join(lines)


class SetDownloadDirAction(BaseBrowserAction):
    action_type = "set_download_dir"
    category = "downloads"
    description = "Configure the browser context's download directory for all subsequent downloads."
    schema = {
        "path": {"type": "string", "description": "Absolute or relative path to the directory where downloads should be saved"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        path = data.get("path", "")
        if not path:
            raise ValueError("A directory path is required for set_download_dir")
        # Playwright sets download dir at context creation time; we store it as metadata here
        # and also attempt to set via CDP if chromium
        try:
            cdp = await page.context.new_cdp_session(page)
            await cdp.send("Browser.setDownloadBehavior", {
                "behavior": "allow",
                "downloadPath": path
            })
            await cdp.detach()
        except Exception:
            pass  # Non-chromium or CDP unavailable; path is noted in result
        return {"success": True, "action": self.action_type, "download_dir": path}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        path = data.get("path", "./downloads")
        escaped = path.replace("\\", "\\\\")
        return (
            f'# Set download directory via CDP\n'
            f'cdp = await page.context.new_cdp_session(page)\n'
            f'await cdp.send("Browser.setDownloadBehavior", {{"behavior": "allow", "downloadPath": r"{escaped}"}})\n'
            f'await cdp.detach()'
        )


class GetDownloadsAction(BaseBrowserAction):
    action_type = "get_downloads"
    category = "downloads"
    description = "Return a list of all downloads recorded during the current browser context session."
    schema = {}

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        # Playwright does not provide a built-in download list API; this action
        # returns context-level metadata stored in __hyperflow_downloads__ if injected.
        downloads = await page.evaluate(
            "typeof window.__hyperflow_downloads__ !== 'undefined' ? window.__hyperflow_downloads__ : []"
        )
        return {"success": True, "action": self.action_type, "downloads": downloads, "count": len(downloads)}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        return (
            f"# Get all recorded downloads from session\n"
            f"downloads = {prefix}page.evaluate("
            f"\"typeof window.__hyperflow_downloads__ !== 'undefined' ? window.__hyperflow_downloads__ : []\")"
        )
