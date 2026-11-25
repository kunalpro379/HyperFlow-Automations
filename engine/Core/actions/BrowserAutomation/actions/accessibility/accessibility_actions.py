"""
Accessibility Actions
Provides actions for querying and validating ARIA attributes,
roles, focus states, accessible names, and tab order.
"""
from typing import Dict, Any
from ..base import BaseBrowserAction


class GetAriaLabelAction(BaseBrowserAction):
    action_type = "get_aria_label"
    category = "accessibility"
    description = "Return the aria-label attribute value of the specified element."
    schema = {
        "selector": {"type": "string", "description": "Element selector (CSS, XPath, aria-label, text, etc.)"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        aria_label = await page.get_attribute(selector, "aria-label")
        return {"success": True, "action": self.action_type, "selector": selector, "aria_label": aria_label}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        selector = data.get("selector", "")
        escaped = selector.replace('"', '\\"')
        return f'# Get aria-label attribute\naria_label = {prefix}page.locator("{escaped}").get_attribute("aria-label")'


class GetRoleAction(BaseBrowserAction):
    action_type = "get_role"
    category = "accessibility"
    description = "Return the ARIA role of the specified element (from role attribute or implicit role)."
    schema = {
        "selector": {"type": "string", "description": "Element selector (CSS, XPath, aria-label, text, etc.)"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        role = await page.eval_on_selector(
            selector,
            "el => el.getAttribute('role') || el.tagName.toLowerCase()"
        )
        return {"success": True, "action": self.action_type, "selector": selector, "role": role}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        selector = data.get("selector", "")
        escaped = selector.replace('"', '\\"')
        return (
            f'# Get element ARIA role\n'
            f'role = {prefix}page.locator("{escaped}").evaluate("el => el.getAttribute(\'role\') || el.tagName.toLowerCase()")'
        )


class CheckFocusableAction(BaseBrowserAction):
    action_type = "check_focusable"
    category = "accessibility"
    description = "Check whether an element is focusable (can receive keyboard focus)."
    schema = {
        "selector": {"type": "string", "description": "Element selector (CSS, XPath, aria-label, text, etc.)"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        is_focusable = await page.eval_on_selector(
            selector,
            """el => {
                const tag = el.tagName.toLowerCase();
                const focusable_tags = ['input', 'button', 'select', 'textarea', 'a', 'details'];
                if (focusable_tags.includes(tag) && !el.disabled) return true;
                const tab_index = el.getAttribute('tabindex');
                return tab_index !== null && parseInt(tab_index) >= 0;
            }"""
        )
        return {"success": True, "action": self.action_type, "selector": selector, "is_focusable": is_focusable}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        selector = data.get("selector", "")
        escaped = selector.replace('"', '\\"')
        return (
            f'# Check if element is focusable\n'
            f'is_focusable = {prefix}page.locator("{escaped}").evaluate("""el => {{\n'
            f'    const tags = ["input","button","select","textarea","a","details"];\n'
            f'    if (tags.includes(el.tagName.toLowerCase()) && !el.disabled) return true;\n'
            f'    const ti = el.getAttribute("tabindex");\n'
            f'    return ti !== null && parseInt(ti) >= 0;\n'
            f'}}""")'
        )


class GetAccessibleNameAction(BaseBrowserAction):
    action_type = "get_accessible_name"
    category = "accessibility"
    description = "Return the computed accessible name of an element (aria-label, aria-labelledby, or inner text)."
    schema = {
        "selector": {"type": "string", "description": "Element selector (CSS, XPath, aria-label, text, etc.)"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        accessible_name = await page.eval_on_selector(
            selector,
            """el => {
                const label = el.getAttribute('aria-label');
                if (label) return label;
                const labelledById = el.getAttribute('aria-labelledby');
                if (labelledById) {
                    const labelEl = document.getElementById(labelledById);
                    if (labelEl) return labelEl.innerText.trim();
                }
                return el.innerText ? el.innerText.trim() : el.getAttribute('title') || '';
            }"""
        )
        return {"success": True, "action": self.action_type, "selector": selector, "accessible_name": accessible_name}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        selector = data.get("selector", "")
        escaped = selector.replace('"', '\\"')
        return (
            f'# Get computed accessible name\n'
            f'accessible_name = {prefix}page.locator("{escaped}").evaluate("""el => {{\n'
            f'    const label = el.getAttribute("aria-label");\n'
            f'    if (label) return label;\n'
            f'    const lbId = el.getAttribute("aria-labelledby");\n'
            f'    if (lbId) {{ const lbEl = document.getElementById(lbId); if (lbEl) return lbEl.innerText.trim(); }}\n'
            f'    return el.innerText ? el.innerText.trim() : el.getAttribute("title") || "";\n'
            f'}}""")'
        )


class GetTabIndexAction(BaseBrowserAction):
    action_type = "get_tab_index"
    category = "accessibility"
    description = "Return the tabIndex value of the specified element."
    schema = {
        "selector": {"type": "string", "description": "Element selector (CSS, XPath, aria-label, text, etc.)"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        tab_index = await page.eval_on_selector(selector, "el => el.tabIndex")
        return {"success": True, "action": self.action_type, "selector": selector, "tab_index": tab_index}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        selector = data.get("selector", "")
        escaped = selector.replace('"', '\\"')
        return f'# Get tabIndex of element\ntab_index = {prefix}page.locator("{escaped}").evaluate("el => el.tabIndex")'


class GetAllAriaAttributesAction(BaseBrowserAction):
    action_type = "get_all_aria_attributes"
    category = "accessibility"
    description = "Return a dictionary of all aria-* attributes present on the specified element."
    schema = {
        "selector": {"type": "string", "description": "Element selector (CSS, XPath, aria-label, text, etc.)"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        aria_attrs = await page.eval_on_selector(
            selector,
            """el => {
                const result = {};
                for (const attr of el.attributes) {
                    if (attr.name.startsWith('aria-') || attr.name === 'role') {
                        result[attr.name] = attr.value;
                    }
                }
                return result;
            }"""
        )
        return {"success": True, "action": self.action_type, "selector": selector, "aria_attributes": aria_attrs}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        selector = data.get("selector", "")
        escaped = selector.replace('"', '\\"')
        return (
            f'# Get all aria-* attributes from element\n'
            f'aria_attrs = {prefix}page.locator("{escaped}").evaluate("""el => {{\n'
            f'    const result = {{}};\n'
            f'    for (const attr of el.attributes) {{\n'
            f'        if (attr.name.startsWith("aria-") || attr.name === "role") result[attr.name] = attr.value;\n'
            f'    }}\n'
            f'    return result;\n'
            f'}}""")'
        )
