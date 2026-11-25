"""
Assertion Actions
Provides structured expect/assert actions for validating page and element state.
"""
from typing import Dict, Any
from ..base import BaseBrowserAction


class AssertTextAction(BaseBrowserAction):
    action_type = "assert_text"
    category = "assertions"
    description = "Assert that an element contains the expected text."
    schema = {
        "selector": {"type": "string", "description": "Element selector (CSS, XPath, aria-label, text, etc.)"},
        "expected": {"type": "string", "description": "Text value expected to be present in the element"},
        "exact": {"type": "boolean", "description": "If true, match the full text exactly (default: false)"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        expected = data.get("expected", "")
        exact = bool(data.get("exact", False))
        from playwright.async_api import expect
        locator = page.locator(selector)
        if exact:
            await expect(locator).to_have_text(expected)
        else:
            await expect(locator).to_contain_text(expected)
        return {"success": True, "action": self.action_type, "selector": selector, "expected": expected}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        selector = data.get("selector", "")
        expected = data.get("expected", "")
        exact = data.get("exact", False)
        escaped_sel = selector.replace('"', '\\"')
        escaped_exp = expected.replace('"', '\\"')
        method = "to_have_text" if exact else "to_contain_text"
        return (
            f'# Assert text in element\n'
            f'{prefix}expect(page.locator("{escaped_sel}")).{method}("{escaped_exp}")'
        )


class AssertVisibleAction(BaseBrowserAction):
    action_type = "assert_visible"
    category = "assertions"
    description = "Assert that an element is visible on the page."
    schema = {
        "selector": {"type": "string", "description": "Element selector (CSS, XPath, aria-label, text, etc.)"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        from playwright.async_api import expect
        await expect(page.locator(selector)).to_be_visible()
        return {"success": True, "action": self.action_type, "selector": selector}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        selector = data.get("selector", "")
        escaped = selector.replace('"', '\\"')
        return f'# Assert element is visible\n{prefix}expect(page.locator("{escaped}")).to_be_visible()'


class AssertHiddenAction(BaseBrowserAction):
    action_type = "assert_hidden"
    category = "assertions"
    description = "Assert that an element is hidden or not present on the page."
    schema = {
        "selector": {"type": "string", "description": "Element selector (CSS, XPath, aria-label, text, etc.)"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        from playwright.async_api import expect
        await expect(page.locator(selector)).to_be_hidden()
        return {"success": True, "action": self.action_type, "selector": selector}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        selector = data.get("selector", "")
        escaped = selector.replace('"', '\\"')
        return f'# Assert element is hidden\n{prefix}expect(page.locator("{escaped}")).to_be_hidden()'


class AssertEnabledAction(BaseBrowserAction):
    action_type = "assert_enabled"
    category = "assertions"
    description = "Assert that an element (e.g. button, input) is enabled and not disabled."
    schema = {
        "selector": {"type": "string", "description": "Element selector (CSS, XPath, aria-label, text, etc.)"},
        "enabled": {"type": "boolean", "description": "True to assert enabled, False to assert disabled (default: true)"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        enabled = bool(data.get("enabled", True))
        from playwright.async_api import expect
        locator = page.locator(selector)
        if enabled:
            await expect(locator).to_be_enabled()
        else:
            await expect(locator).to_be_disabled()
        return {"success": True, "action": self.action_type, "selector": selector, "enabled": enabled}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        selector = data.get("selector", "")
        enabled = data.get("enabled", True)
        escaped = selector.replace('"', '\\"')
        method = "to_be_enabled" if enabled else "to_be_disabled"
        return f'# Assert element {"enabled" if enabled else "disabled"}\n{prefix}expect(page.locator("{escaped}")).{method}()'


class AssertCheckedAction(BaseBrowserAction):
    action_type = "assert_checked"
    category = "assertions"
    description = "Assert that a checkbox or radio button is in the checked state."
    schema = {
        "selector": {"type": "string", "description": "Element selector (CSS, XPath, aria-label, text, etc.)"},
        "checked": {"type": "boolean", "description": "True to assert checked, False to assert unchecked (default: true)"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        checked = bool(data.get("checked", True))
        from playwright.async_api import expect
        locator = page.locator(selector)
        if checked:
            await expect(locator).to_be_checked()
        else:
            await expect(locator).not_.to_be_checked()
        return {"success": True, "action": self.action_type, "selector": selector, "checked": checked}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        selector = data.get("selector", "")
        checked = data.get("checked", True)
        escaped = selector.replace('"', '\\"')
        method = "to_be_checked()" if checked else "not_.to_be_checked()"
        return f'# Assert element {"checked" if checked else "unchecked"}\n{prefix}expect(page.locator("{escaped}")).{method}'


class AssertAttributeAction(BaseBrowserAction):
    action_type = "assert_attribute"
    category = "assertions"
    description = "Assert that an element has a specific attribute with an expected value."
    schema = {
        "selector": {"type": "string", "description": "Element selector (CSS, XPath, aria-label, text, etc.)"},
        "attribute": {"type": "string", "description": "Name of the HTML attribute to assert"},
        "expected": {"type": "string", "description": "Expected value of the attribute"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        attribute = data.get("attribute", "")
        expected = data.get("expected", "")
        from playwright.async_api import expect
        await expect(page.locator(selector)).to_have_attribute(attribute, expected)
        return {"success": True, "action": self.action_type, "selector": selector, "attribute": attribute, "expected": expected}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        selector = data.get("selector", "")
        attribute = data.get("attribute", "")
        expected = data.get("expected", "")
        escaped_sel = selector.replace('"', '\\"')
        escaped_attr = attribute.replace('"', '\\"')
        escaped_exp = expected.replace('"', '\\"')
        return (
            f'# Assert element attribute\n'
            f'{prefix}expect(page.locator("{escaped_sel}")).to_have_attribute("{escaped_attr}", "{escaped_exp}")'
        )


class AssertCountAction(BaseBrowserAction):
    action_type = "assert_count"
    category = "assertions"
    description = "Assert that the number of elements matching a selector equals the expected count."
    schema = {
        "selector": {"type": "string", "description": "Element selector (CSS, XPath, aria-label, text, etc.)"},
        "count": {"type": "integer", "description": "Expected number of matching elements"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        count = int(data.get("count", 0))
        from playwright.async_api import expect
        await expect(page.locator(selector)).to_have_count(count)
        return {"success": True, "action": self.action_type, "selector": selector, "count": count}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        selector = data.get("selector", "")
        count = data.get("count", 0)
        escaped = selector.replace('"', '\\"')
        return f'# Assert element count\n{prefix}expect(page.locator("{escaped}")).to_have_count({count})'


class AssertUrlAction(BaseBrowserAction):
    action_type = "assert_url"
    category = "assertions"
    description = "Assert that the current page URL matches or contains the expected value."
    schema = {
        "expected": {"type": "string", "description": "Expected URL string or pattern (supports wildcards)"},
        "exact": {"type": "boolean", "description": "If true, match the full URL exactly (default: false)"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        expected = data.get("expected", "")
        exact = bool(data.get("exact", False))
        from playwright.async_api import expect
        if exact:
            await expect(page).to_have_url(expected)
        else:
            await expect(page).to_have_url(f"**{expected}**")
        return {"success": True, "action": self.action_type, "expected": expected, "current_url": page.url}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        expected = data.get("expected", "")
        exact = data.get("exact", False)
        escaped = expected.replace('"', '\\"')
        pattern = escaped if exact else f"**{escaped}**"
        return f'# Assert page URL\n{prefix}expect(page).to_have_url("{pattern}")'


class AssertTitleAction(BaseBrowserAction):
    action_type = "assert_title"
    category = "assertions"
    description = "Assert that the page title matches or contains the expected string."
    schema = {
        "expected": {"type": "string", "description": "Expected page title or substring"},
        "exact": {"type": "boolean", "description": "If true, match the full title exactly (default: false)"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        expected = data.get("expected", "")
        exact = bool(data.get("exact", False))
        actual_title = await page.title()
        from playwright.async_api import expect
        await expect(page).to_have_title(expected)
        return {"success": True, "action": self.action_type, "expected": expected, "actual_title": actual_title}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        expected = data.get("expected", "")
        escaped = expected.replace('"', '\\"')
        return f'# Assert page title\n{prefix}expect(page).to_have_title("{escaped}")'
