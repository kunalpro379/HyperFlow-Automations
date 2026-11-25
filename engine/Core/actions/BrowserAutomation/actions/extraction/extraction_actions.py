"""
Extraction & Data Scraping Actions
"""
from ..base import BaseBrowserAction
from typing import Dict, Any


class ExtractTextAction(BaseBrowserAction):
    action_type = "browser_extract_text"
    category = "Extraction"
    description = "Extracts visible inner text from element(s)."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        raw_sel = data.get("selector", "body")
        selector = await self.resolve_selector(page, data) if raw_sel != "body" else "body"
        await page.wait_for_selector(selector, timeout=8000)
        texts = await page.eval_on_selector_all(
            selector, 'els => els.map(el => el.innerText).join("\\n\\n")'
        )
        truncated = False
        if len(texts) > 10000:
            texts = texts[:10000] + " ...(truncated)"
            truncated = True
        return {"text": texts, "selector": selector, "char_count": len(texts), "truncated": truncated}


class ExtractHtmlAction(BaseBrowserAction):
    action_type = "browser_extract_html"
    category = "Extraction"
    description = "Extracts innerHTML of the matched element."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        await page.wait_for_selector(selector, timeout=8000)
        html = await page.inner_html(selector)
        truncated = False
        if len(html) > 12000:
            html = html[:12000] + " ...(truncated)"
            truncated = True
        return {"html": html, "selector": selector, "char_count": len(html), "truncated": truncated}


class ExtractTableAction(BaseBrowserAction):
    action_type = "browser_extract_table"
    category = "Extraction"
    description = "Extracts structured table rows and cells as a 2D JSON array."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        await page.wait_for_selector(selector, timeout=8000)
        script = """
        el => {
            const rows = Array.from(el.querySelectorAll('tr'));
            return rows.map(tr => Array.from(tr.querySelectorAll('th, td')).map(cell => cell.innerText.trim()));
        }
        """
        table_data = await page.eval_on_selector(selector, script)
        return {"table_data": table_data, "row_count": len(table_data), "selector": selector}


class ExtractListAction(BaseBrowserAction):
    action_type = "browser_extract_list"
    category = "Extraction"
    description = "Extracts items from an ordered or unordered list (li elements)."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        await page.wait_for_selector(selector, timeout=8000)
        items = await page.eval_on_selector(
            selector, "el => Array.from(el.querySelectorAll('li')).map(li => li.innerText.trim())"
        )
        return {"list_items": items, "item_count": len(items), "selector": selector}


class ExtractLinksAction(BaseBrowserAction):
    action_type = "browser_extract_links"
    category = "Extraction"
    description = "Extracts all hyperlink URLs and texts from the page or a container."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        scope = data.get("selector", "")
        if scope:
            selector = await self.resolve_selector(page, data)
            script = "el => Array.from(el.querySelectorAll('a[href]')).map(a => ({ text: a.innerText.trim(), href: a.href }))"
            links = await page.eval_on_selector(selector, script)
        else:
            script = "() => Array.from(document.querySelectorAll('a[href]')).map(a => ({ text: a.innerText.trim(), href: a.href }))"
            links = await page.evaluate(script)

        # Filter out javascript: or empty
        valid_links = [l for l in links if l.get("href") and not l["href"].startswith("javascript:")]
        return {"links": valid_links[:200], "total_links": len(valid_links)}


class GetAttributeAction(BaseBrowserAction):
    action_type = "browser_get_attribute"
    category = "Extraction"
    description = "Retrieves a specific attribute value (href, src, value, data-*, etc.)."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        attr_name = data.get("attribute", "href")
        val = await page.get_attribute(selector, attr_name)
        return {"selector": selector, "attribute": attr_name, "value": val}


class GetAllAttributesAction(BaseBrowserAction):
    action_type = "browser_get_all_attributes"
    category = "Extraction"
    description = "Extracts all attributes of an element as key-value pairs."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        attrs = await page.eval_on_selector(
            selector, "el => Object.fromEntries(Array.from(el.attributes).map(a => [a.name, a.value]))"
        )
        return {"selector": selector, "attributes": attrs}


class PageInfoAction(BaseBrowserAction):
    action_type = "browser_page_info"
    category = "Extraction"
    description = "Returns current page URL, title, and readyState."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        return {
            "url": page.url,
            "title": await page.title(),
            "readyState": await page.evaluate("() => document.readyState")
        }
