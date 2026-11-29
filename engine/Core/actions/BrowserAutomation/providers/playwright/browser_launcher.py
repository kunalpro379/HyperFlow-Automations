"""Launches Playwright persistent Chrome/Chromium contexts maximized with DevTools OFF by default."""
import logging
from typing import Any, Optional, Tuple

logger = logging.getLogger("BrowserAutomation.Playwright.Launcher")


class BrowserLauncher:
    """Handles Playwright browser initialization with full-size viewport and clean flags."""

    @staticmethod
    async def launch_persistent(
        channel: str,
        user_data_dir: str,
        headless: bool,
        slow_mo: int,
        open_devtools: bool = False,
    ) -> Tuple[Any, Any, Any]:
        from playwright.async_api import async_playwright

        pw = await async_playwright().start()

        launch_args = [
            "--disable-blink-features=AutomationControlled",
            "--no-first-run",
            "--no-default-browser-check",
        ]
        if not headless:
            launch_args.append("--start-maximized")
        if open_devtools and not headless:
            launch_args.append("--auto-open-devtools-for-tabs")

        context_kwargs = {
            "user_data_dir": user_data_dir,
            "headless": headless,
            "args": launch_args,
            "ignore_default_args": ["--enable-automation"],
            "slow_mo": slow_mo,
        }
        if headless:
            context_kwargs["viewport"] = {"width": 1920, "height": 1080}
        else:
            context_kwargs["no_viewport"] = True

        browser = None
        try:
            logger.info(f"Launching Chrome channel '{channel}' (maximized, devtools={open_devtools})...")
            browser = await pw.chromium.launch_persistent_context(channel=channel, **context_kwargs)
        except Exception as chrome_err:
            logger.warning(f"Channel '{channel}' failed ({chrome_err}). Falling back to bundled Chromium...")
            browser = await pw.chromium.launch_persistent_context(**context_kwargs)

        page = browser.pages[0] if browser.pages else await browser.new_page()
        return pw, browser, page
