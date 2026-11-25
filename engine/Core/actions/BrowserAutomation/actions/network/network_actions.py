"""
Network Interception & Mocking Actions
"""
from ..base import BaseBrowserAction
from typing import Dict, Any


class InterceptRequestAction(BaseBrowserAction):
    action_type = "browser_intercept_request"
    category = "Network"
    description = "Intercepts, blocks, or modifies network requests matching a URL pattern."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        url_pattern = data.get("urlPattern") or data.get("pattern") or "**/*"
        action = data.get("action", "abort").lower()

        async def _route_handler(route):
            if action == "abort":
                await route.abort()
            else:
                await route.continue_()

        await page.route(url_pattern, _route_handler)
        return {"intercepting": url_pattern, "action": action}


class MockResponseAction(BaseBrowserAction):
    action_type = "browser_mock_response"
    category = "Network"
    description = "Mocks network responses matching a pattern with custom JSON/HTML body."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        import json
        url_pattern = data.get("urlPattern") or data.get("pattern") or ""
        status = int(data.get("status", 200))
        body = data.get("body", {})
        body_str = json.dumps(body) if isinstance(body, (dict, list)) else str(body)

        async def _mock_handler(route):
            await route.fulfill(
                status=status,
                content_type="application/json" if isinstance(body, (dict, list)) else "text/html",
                body=body_str
            )

        await page.route(url_pattern, _mock_handler)
        return {"mocked_url": url_pattern, "status": status}
