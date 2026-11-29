"""Deterministic DOM filtering & relevance scoring for low-token LLM contexts."""
import re
from typing import Any, Dict, List


class DOMFilter:
    """Filters and ranks interactive elements by task keyword & semantic relevance."""

    @staticmethod
    def _tokenize(query: str) -> List[str]:
        return [t for t in re.split(r"\W+", (query or "").lower()) if len(t) > 1]

    @classmethod
    def score_element(cls, el: Dict[str, Any], query_tokens: List[str], action_filter: str = "") -> int:
        score = 10 if el.get("inViewport", el.get("position", {}).get("inViewport")) else 0
        if el.get("enabled", not el.get("isDisabled", False)):
            score += 5

        tag = (el.get("tag") or "").lower()
        role = (el.get("role") or "").lower()
        if action_filter == "fill" and tag in ("input", "textarea", "select"):
            score += 20
        elif action_filter == "click" and (tag in ("button", "a") or role in ("button", "link", "tab")):
            score += 20

        if query_tokens:
            haystack = " ".join([
                str(el.get("name") or el.get("accessibleName") or ""),
                str(el.get("label") or ""),
                str(el.get("placeholder") or ""),
                str(el.get("text") or ""),
                str(el.get("nearby") or el.get("domContext", {}).get("nearbyHeading") or ""),
                str(el.get("bestSelector") or el.get("selector") or ""),
            ]).lower()
            for tok in query_tokens:
                if tok in haystack:
                    score += 25
        return score

    @classmethod
    def rank_and_budget(
        cls,
        elements: List[Dict[str, Any]],
        query: str = "",
        action_filter: str = "",
        max_elements: int = 20,
    ) -> List[Dict[str, Any]]:
        tokens = cls._tokenize(query)
        scored = []
        for el in elements:
            if el.get("visible") is False or el.get("isVisible") is False:
                continue
            rel = cls.score_element(el, tokens, action_filter)
            scored.append((rel, el))
        scored.sort(key=lambda pair: pair[0], reverse=True)
        return [item[1] for item in scored[:max_elements]]

    @staticmethod
    async def extract_from_playwright(page, query: str = "", action_filter: str = "", max_elements: int = 25) -> Dict[str, Any]:
        """Extracts compact visible interactive elements directly from a Playwright page."""
        script = """
        (() => {
            const url = window.location.href;
            const title = document.title;
            const out = [];
            const nodes = Array.from(document.querySelectorAll(
                'button, a, input, select, textarea, [role="button"], [role="link"], [role="textbox"], [role="combobox"], [role="checkbox"], [role="radio"], [role="tab"], [data-testid]'
            ));
            for (const el of nodes) {
                if (el.tagName === 'INPUT' && el.type === 'hidden') continue;
                const r = el.getBoundingClientRect();
                const cs = window.getComputedStyle(el);
                if (r.width <= 0 || r.height <= 0 || cs.display === 'none' || cs.visibility === 'hidden') continue;
                const tag = el.tagName.toLowerCase();
                let formLabel = '';
                if (el.id) {
                    const l = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
                    if (l) formLabel = (l.innerText || '').trim();
                }
                const text = (el.innerText || el.value || '').trim().replace(/\\s+/g, ' ').slice(0, 60);
                out.push({
                    tag,
                    role: el.getAttribute('role') || '',
                    type: el.getAttribute('type') || '',
                    id: el.id || '',
                    name: el.getAttribute('name') || '',
                    testId: el.getAttribute('data-testid') || el.getAttribute('data-cy') || '',
                    ariaLabel: el.getAttribute('aria-label') || '',
                    placeholder: el.getAttribute('placeholder') || '',
                    label: formLabel || el.getAttribute('aria-label') || el.getAttribute('placeholder') || text,
                    text,
                    visible: true,
                    enabled: !el.disabled,
                    inViewport: r.bottom >= 0 && r.top <= window.innerHeight,
                    position: { left: Math.round(r.left), top: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) }
                });
            }
            return { url, title, elements: out };
        })()
        """
        raw = await page.evaluate(script)
        ranked = DOMFilter.rank_and_budget(raw.get("elements", []), query=query, action_filter=action_filter, max_elements=max_elements)
        return {
            "url": raw.get("url", page.url),
            "title": raw.get("title", ""),
            "totalInteractive": len(raw.get("elements", [])),
            "elements": ranked,
        }
