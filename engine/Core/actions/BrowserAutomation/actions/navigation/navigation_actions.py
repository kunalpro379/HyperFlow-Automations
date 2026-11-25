"""
Navigation Actions
"""
from ..base import BaseBrowserAction
from typing import Dict, Any


class NavigateAction(BaseBrowserAction):
    action_type = "browser_navigate"
    category = "Navigation"
    description = "Navigates the browser to the specified URL."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        url = (data.get("url") or data.get("value") or "").strip()
        if not url:
            raise ValueError("URL is required for browser_navigate")
        if not url.startswith(("http://", "https://", "file://", "about:")):
            url = "https://" + url

        wait_until = data.get("waitUntil", "domcontentloaded")
        try:
            await page.bring_to_front()
        except Exception:
            pass

        timeout = int(data.get("timeout", 30000))
        await page.goto(url, wait_until=wait_until, timeout=timeout)
        await page.wait_for_timeout(500)
        return {"title": await page.title(), "url": page.url}


class ReloadAction(BaseBrowserAction):
    action_type = "browser_reload"
    category = "Navigation"
    description = "Reloads the current webpage."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        wait_until = data.get("waitUntil", "domcontentloaded")
        await page.reload(wait_until=wait_until)
        await page.wait_for_timeout(500)
        return {"reloaded": True, "title": await page.title(), "url": page.url}


class GoBackAction(BaseBrowserAction):
    action_type = "browser_go_back"
    category = "Navigation"
    description = "Navigates back to the previous page in history."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        await page.go_back()
        await page.wait_for_timeout(500)
        return {"went_back": True, "title": await page.title(), "url": page.url}


class GoForwardAction(BaseBrowserAction):
    action_type = "browser_go_forward"
    category = "Navigation"
    description = "Navigates forward to the next page in history."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        await page.go_forward()
        await page.wait_for_timeout(500)
        return {"went_forward": True, "title": await page.title(), "url": page.url}


class NewTabAction(BaseBrowserAction):
    action_type = "browser_new_tab"
    category = "Navigation"
    description = "Opens a new browser tab and navigates optionally."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        context = page.context
        new_page = await context.new_page()
        url = (data.get("url") or data.get("value") or "").strip()
        if url:
            if not url.startswith(("http://", "https://", "file://", "about:")):
                url = "https://" + url
            await new_page.goto(url, wait_until="domcontentloaded")
        return {
            "tab_opened": True,
            "url": new_page.url,
            "title": await new_page.title(),
            "total_tabs": len(context.pages)
        }


class CloseTabAction(BaseBrowserAction):
    action_type = "browser_close_tab"
    category = "Navigation"
    description = "Closes the current active tab."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        context = page.context
        remaining = max(len(context.pages) - 1, 0)
        await page.close()
        return {"tab_closed": True, "remaining_tabs": remaining}


class SwitchTabAction(BaseBrowserAction):
    action_type = "browser_switch_tab"
    category = "Navigation"
    description = "Switches focus to another open tab by index or title/url pattern."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        context = page.context
        pages = context.pages
        target_idx = data.get("tabIndex")
        pattern = (data.get("pattern") or data.get("url") or "").strip()

        target_page = None
        if target_idx is not None and 0 <= int(target_idx) < len(pages):
            target_page = pages[int(target_idx)]
        elif pattern:
            for p in pages:
                if pattern in p.url or pattern in (await p.title()):
                    target_page = p
                    break

        if not target_page:
            target_page = pages[-1]

        await target_page.bring_to_front()
        return {"switched_to": target_page.url, "title": await target_page.title()}
