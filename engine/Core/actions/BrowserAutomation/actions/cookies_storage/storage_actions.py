"""
Cookies & Browser Storage Actions
"""
from ..base import BaseBrowserAction
from typing import Dict, Any, List


class CookiesAction(BaseBrowserAction):
    action_type = "browser_get_cookies"
    category = "Storage"
    description = "Gets, sets, or clears browser cookies."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        sub_action = data.get("action") or data.get("type") or "browser_get_cookies"
        context = page.context

        if "set" in sub_action:
            cookie_obj = {
                "name": str(data.get("name", "session")),
                "value": str(data.get("value", "")),
                "url": page.url if not data.get("domain") else None,
                "domain": data.get("domain"),
                "path": data.get("path", "/")
            }
            # Remove None values
            cookie_obj = {k: v for k, v in cookie_obj.items() if v is not None}
            await context.add_cookies([cookie_obj])
            return {"set_cookie": cookie_obj["name"]}

        elif "clear" in sub_action:
            await context.clear_cookies()
            return {"cleared_cookies": True}

        else:
            cookies = await context.cookies()
            return {"cookies": cookies, "count": len(cookies)}


class SetCookieAction(BaseBrowserAction):
    action_type = "browser_set_cookie"
    category = "Storage"
    description = "Sets a browser cookie in the current context."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        context = page.context
        cookie_obj = {
            "name": str(data.get("name", "session")),
            "value": str(data.get("value", "")),
            "url": page.url if not data.get("domain") else None,
            "domain": data.get("domain"),
            "path": data.get("path", "/")
        }
        cookie_obj = {k: v for k, v in cookie_obj.items() if v is not None}
        await context.add_cookies([cookie_obj])
        return {"cookie_set": cookie_obj["name"], "url": page.url}


class ClearCookiesAction(BaseBrowserAction):
    action_type = "browser_clear_cookies"
    category = "Storage"
    description = "Clears all browser cookies in current context."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        await page.context.clear_cookies()
        return {"cookies_cleared": True}


class LocalStorageAction(BaseBrowserAction):
    action_type = "browser_local_storage_get"
    category = "Storage"
    description = "Gets, sets, or clears window.localStorage values."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        op = data.get("operation") or data.get("action") or "get"
        key = data.get("key", "")
        value = data.get("value", "")

        if op == "set" or "set" in data.get("type", ""):
            await page.evaluate(f"localStorage.setItem({repr(key)}, {repr(value)})")
            return {"local_storage_set": key, "value": value}
        elif op == "clear" or "clear" in data.get("type", ""):
            await page.evaluate("localStorage.clear()")
            return {"local_storage_cleared": True}
        else:
            if key:
                val = await page.evaluate(f"localStorage.getItem({repr(key)})")
                return {"key": key, "value": val}
            else:
                all_items = await page.evaluate("() => Object.fromEntries(Object.entries(localStorage))")
                return {"items": all_items}


class SessionStorageAction(BaseBrowserAction):
    action_type = "browser_session_storage"
    category = "Storage"
    description = "Gets, sets, or clears window.sessionStorage values."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        op = data.get("operation", "get")
        key = data.get("key", "")
        value = data.get("value", "")

        if op == "set":
            await page.evaluate(f"sessionStorage.setItem({repr(key)}, {repr(value)})")
            return {"session_storage_set": key}
        elif op == "clear":
            await page.evaluate("sessionStorage.clear()")
            return {"session_storage_cleared": True}
        else:
            val = await page.evaluate(f"sessionStorage.getItem({repr(key)})") if key else await page.evaluate("() => Object.fromEntries(Object.entries(sessionStorage))")
            return {"result": val}
