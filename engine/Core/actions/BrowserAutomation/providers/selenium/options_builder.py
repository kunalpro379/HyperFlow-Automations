"""Selenium Chrome options builder (maximized, anti-detection, no DevTools)."""
from typing import Any, Dict


class SeleniumOptionsBuilder:
    """Builds Selenium Chrome Options matching Hyperflow's full-size browser defaults."""

    @staticmethod
    def build(node_data: Dict[str, Any]):
        from selenium.webdriver.chrome.options import Options

        options = Options()
        if node_data.get("headless"):
            options.add_argument("--headless=new")
            options.add_argument("--window-size=1920,1080")
        else:
            options.add_argument("--start-maximized")

        options.add_argument("--disable-blink-features=AutomationControlled")
        options.add_argument("--no-first-run")
        options.add_argument("--no-default-browser-check")
        options.add_experimental_option("excludeSwitches", ["enable-automation"])
        return options
