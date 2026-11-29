"""Multi-tab routing helper for Playwright persistent sessions."""
import logging
from typing import Any, Dict

logger = logging.getLogger("BrowserAutomation.Playwright.TabRouter")


class TabRouter:
    """Brings the tab containing a target selector to the front when multiple tabs are open."""

    @staticmethod
    async def route_to_matching_tab(sess: Any, target_page: Any, action_data: Dict[str, Any]) -> Any:
        if not sess or not sess.browser:
            return target_page

        action_type = action_data.get("type", "")
        target_selector = action_data.get("selector") or action_data.get("url")
        if not target_selector or action_type.startswith("browser_navigate"):
            return target_page

        alive = sess.get_alive_pages()
        if len(alive) <= 1:
            return target_page

        primary = str(target_selector).split(",")[0].strip()
        try:
            if await target_page.query_selector(primary):
                return target_page
        except Exception:
            pass

        for other_page in reversed(alive):
            if other_page == target_page:
                continue
            try:
                if await other_page.query_selector(primary):
                    logger.info(f"Target '{primary}' found in tab '{other_page.url}'. Bringing to front.")
                    await other_page.bring_to_front()
                    sess.page = other_page
                    return other_page
            except Exception:
                continue

        return target_page
