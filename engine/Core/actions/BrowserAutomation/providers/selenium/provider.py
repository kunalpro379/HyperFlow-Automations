"""
Selenium Browser Automation Provider
Secondary browser provider illustrating multi-provider capability.
"""
from typing import Dict, Any
from ..base_provider import IBrowserProvider


class SeleniumProvider(IBrowserProvider):
    provider_name = "selenium"

    def execute(self, node_data: Dict[str, Any]) -> Dict[str, Any]:
        """Execute supported browser actions directly through Selenium."""
        try:
            from selenium import webdriver
            from selenium.webdriver.chrome.options import Options
            from selenium.webdriver.common.by import By
            from selenium.webdriver.common.keys import Keys
        except Exception as e:
            return {"error": "Selenium is not available. Install selenium and ChromeDriver.", "details": str(e)}

        options = Options()
        if node_data.get("headless"):
            options.add_argument("--headless=new")
        options.add_argument("--disable-blink-features=AutomationControlled")
        try:
            driver = webdriver.Chrome(options=options)
        except Exception as e:
            return {"error": "Unable to launch Selenium Chrome", "details": str(e)}

        try:
            node_type = node_data.get("type", "browser_navigate")
            selector = node_data.get("selector", "")
            if node_type in ("browser_navigate", "navigate"):
                url = node_data.get("url") or node_data.get("value") or ""
                if url and not url.startswith(("http://", "https://")):
                    url = "https://" + url
                driver.get(url)
                output = {"url": driver.current_url, "title": driver.title}
            else:
                element = driver.find_element(By.CSS_SELECTOR, selector) if selector else None
                if node_type in ("browser_click", "click"):
                    element.click()
                    output = {"clicked": selector}
                elif node_type in ("browser_fill", "fill", "type"):
                    element.clear()
                    element.send_keys(str(node_data.get("value", "")))
                    output = {"filled": selector}
                elif node_type in ("browser_press", "press"):
                    element.send_keys(getattr(Keys, str(node_data.get("key", "ENTER")).upper(), Keys.ENTER))
                    output = {"pressed": node_data.get("key", "ENTER")}
                elif node_type in ("browser_get_text", "extract_text"):
                    output = {"text": element.text}
                elif node_type in ("browser_screenshot", "screenshot"):
                    path = node_data.get("path") or "selenium_screenshot.png"
                    driver.save_screenshot(path)
                    output = {"path": path}
                else:
                    return {"error": f"Selenium provider action is not implemented: {node_type}"}
            return {"success": True, "output": output}
        finally:
            if node_data.get("closeSession", False):
                driver.quit()

    def close_session(self, session_id: str) -> bool:
        return True
