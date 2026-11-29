"""Formats semantic/CSS/XPath selectors into clean Playwright locator expressions."""
import re


class LocatorFormatter:
    """Translates Hyperflow multi-strategy selectors into Playwright Python locators."""

    @staticmethod
    def format_locator(selector: str) -> str:
        if not selector:
            return "page"
        sel = selector.strip()

        if sel.startswith("role="):
            role_part = sel[5:]
            if "[" in role_part and role_part.endswith("]"):
                role_type, rest = role_part.split("[", 1)
                attr = rest[:-1]
                if attr.startswith('name="') and attr.endswith('"'):
                    acc_name = attr[6:-1].replace('"', '\\"')
                    return f'page.get_by_role("{role_type}", name="{acc_name}")'
            return f'page.get_by_role("{role_part}")'

        if 'placeholder="' in sel and not sel.startswith("xpath="):
            m = re.search(r'placeholder="([^"]+)"', sel)
            if m:
                return f'page.get_by_placeholder("{m.group(1)}")'

        if sel.startswith('text="') and sel.endswith('"'):
            return f'page.get_by_text("{sel[6:-1]}")'

        if 'data-testid="' in sel and not sel.startswith("xpath="):
            m = re.search(r'data-testid="([^"]+)"', sel)
            if m:
                return f'page.get_by_test_id("{m.group(1)}")'

        escaped = sel.replace('"', '\\"')
        return f'page.locator("{escaped}")'
