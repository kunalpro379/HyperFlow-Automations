"""
Browser Automation Providers Package
Provides modular browser providers (Playwright, Selenium) in isolated sub-packages.
"""
from typing import Dict
from .base_provider import IBrowserProvider
from .playwright.provider import PlaywrightProvider, execute_playwright, ACTION_MAP
from .selenium.provider import SeleniumProvider

PROVIDERS: Dict[str, IBrowserProvider] = {
    "playwright": PlaywrightProvider(),
    "selenium": SeleniumProvider()
}

def get_provider(name: str = "playwright") -> IBrowserProvider:
    return PROVIDERS.get(name.lower(), PROVIDERS["playwright"])

__all__ = [
    "IBrowserProvider",
    "PlaywrightProvider",
    "SeleniumProvider",
    "execute_playwright",
    "ACTION_MAP",
    "get_provider",
    "PROVIDERS"
]
