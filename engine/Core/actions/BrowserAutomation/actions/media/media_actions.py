"""
Media Capture (Screenshot, PDF) Actions
"""
from ..base import BaseBrowserAction
from typing import Dict, Any
import os
import base64
from datetime import datetime


class ScreenshotAction(BaseBrowserAction):
    action_type = "browser_screenshot"
    category = "Media"
    description = "Captures full page or element screenshot."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        raw_sel = data.get("selector", "")
        full_page = data.get("fullPage", False)
        custom_path = data.get("path", "").strip()

        if not custom_path:
            out_dir = os.path.join(os.path.expanduser("~"), ".hyperflow", "screenshots")
            os.makedirs(out_dir, exist_ok=True)
            custom_path = os.path.join(out_dir, f"screenshot_{datetime.now().strftime('%Y%m%d_%H%M%S')}.png")

        if raw_sel:
            selector = await self.resolve_selector(page, data)
            screenshot_bytes = await page.locator(selector).screenshot(path=custom_path)
        else:
            screenshot_bytes = await page.screenshot(path=custom_path, full_page=full_page)

        # Base64 thumbnail preview
        b64_preview = base64.b64encode(screenshot_bytes[:50000]).decode("utf-8") if screenshot_bytes else ""

        return {
            "screenshot_path": custom_path,
            "full_page": full_page,
            "size_bytes": len(screenshot_bytes),
            "preview_base64": f"data:image/png;base64,{b64_preview}" if b64_preview else None
        }


class PdfAction(BaseBrowserAction):
    action_type = "browser_pdf"
    category = "Media"
    description = "Exports the current page to a PDF document."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        custom_path = data.get("path", "").strip()
        if not custom_path:
            out_dir = os.path.join(os.path.expanduser("~"), ".hyperflow", "pdfs")
            os.makedirs(out_dir, exist_ok=True)
            custom_path = os.path.join(out_dir, f"page_{datetime.now().strftime('%Y%m%d_%H%M%S')}.pdf")

        await page.pdf(path=custom_path, format=data.get("format", "A4"))
        return {"pdf_path": custom_path}
