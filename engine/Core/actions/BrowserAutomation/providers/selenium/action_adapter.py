"""Selenium element lookup & action adapter."""
from typing import Any, Dict
from ...selectors.selector_engine import SelectorEngine


class SeleniumActionAdapter:
    """Resolves candidate selectors and executes actions on a Selenium WebDriver."""

    @staticmethod
    def _find_element(driver, selector_or_data: Dict[str, Any]):
        from selenium.webdriver.common.by import By

        raw = selector_or_data.get("selector", "")
        candidates = SelectorEngine.derive_semantic_candidates(raw) if raw else []
        for cand in candidates:
            try:
                if cand.startswith("xpath=") or cand.startswith("//"):
                    xp = cand[6:] if cand.startswith("xpath=") else cand
                    el = driver.find_element(By.XPATH, xp)
                    if el:
                        return el
                else:
                    el = driver.find_element(By.CSS_SELECTOR, cand)
                    if el:
                        return el
            except Exception:
                continue
        return driver.find_element(By.CSS_SELECTOR, raw)

    @classmethod
    def execute_action(cls, driver, node_data: Dict[str, Any]) -> Dict[str, Any]:
        from selenium.webdriver.common.keys import Keys
        from selenium.webdriver.support.ui import Select

        node_type = node_data.get("type", "browser_navigate")
        selector = node_data.get("selector", "")

        if node_type in ("browser_navigate", "browser_open", "navigate"):
            url = node_data.get("url") or node_data.get("value") or ""
            if url and not url.startswith(("http://", "https://")):
                url = "https://" + url
            driver.get(url)
            return {"url": driver.current_url, "title": driver.title}

        if node_type in ("browser_screenshot", "screenshot") and not selector:
            path = node_data.get("path") or "selenium_screenshot.png"
            driver.save_screenshot(path)
            return {"path": path}

        if node_type in ("browser_scroll", "scroll"):
            driver.execute_script(f"window.scrollBy({int(node_data.get('x', 0))}, {int(node_data.get('y', 500))});")
            return {"scrolled": True}

        element = cls._find_element(driver, node_data)
        if node_type in ("browser_click", "click"):
            element.click()
            return {"clicked": selector}
        if node_type in ("browser_fill", "browser_clear_fill", "fill", "type"):
            element.clear()
            element.send_keys(str(node_data.get("value", "")))
            return {"filled": selector}
        if node_type in ("browser_press", "press"):
            key_name = str(node_data.get("key", "ENTER")).upper()
            element.send_keys(getattr(Keys, key_name, Keys.ENTER))
            return {"pressed": key_name}
        if node_type in ("browser_dropdown", "dropdown"):
            Select(element).select_by_visible_text(str(node_data.get("label") or node_data.get("value") or ""))
            return {"selected": selector}
        if node_type in ("browser_check", "check"):
            desired = node_data.get("action", "check") == "check"
            if element.is_selected() != desired:
                element.click()
            return {"checked": desired}
        if node_type in ("browser_extract_text", "browser_get_text", "extract_text"):
            return {"text": element.text}
        if node_type in ("browser_screenshot", "screenshot"):
            path = node_data.get("path") or "selenium_element.png"
            element.screenshot(path)
            return {"path": path}

        return {"error": f"Unsupported Selenium action: {node_type}"}
