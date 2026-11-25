"""
Selector Engine & Multi-Attribute Optimizer
Evaluates webpage elements across multiple strategies (ID, class, attributes, ARIA, text, XPath)
and generates scored, optimized selectors resilient to DOM changes.
"""
import re
from dataclasses import dataclass, asdict
from typing import List, Dict, Any, Optional


@dataclass
class SelectorCandidate:
    strategy: str          # e.g., 'test_id', 'id', 'aria', 'label', 'name', 'text', 'class', 'xpath', 'css'
    selector: str          # The selector string
    score: int             # 0 to 100 confidence/optimization score
    is_unique: bool = False
    match_count: int = 1
    explanation: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


def is_stable_id(id_str: str) -> bool:
    """Checks whether an HTML id is stable (not auto-generated/dynamic)."""
    if not id_str or not isinstance(id_str, str):
        return False
    id_str = id_str.strip()
    if len(id_str) < 2 or len(id_str) > 60:
        return False

    # React 18 useId / framework patterns e.g. :r0:, :r1a:
    if re.search(r":r[0-9a-z]+:", id_str, re.IGNORECASE):
        return False

    # Dynamic UUID / GUID
    if re.search(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", id_str, re.IGNORECASE):
        return False

    # Dynamic framework patterns (numbers at end, ember, mui, etc.)
    dynamic_patterns = [
        r"-\d+$", r"_\d+$", r"^\d+", r"\d{4,}",
        r"^id[-_]?\d+", r"^ember\d+", r"^input[-_]?\d+", r"^btn[-_]?\d+",
        r"^component[-_]?", r"^guid[-_]?", r"^chakra[-_]?", r"^headlessui[-_]?",
        r"^mui[-_]?", r"^css[-_]?", r"^jsx[-_]?", r"^ng[-_]?", r"^v[-_]?\d+"
    ]
    for pat in dynamic_patterns:
        if re.search(pat, id_str, re.IGNORECASE):
            return False

    # Pure hex or random string (e.g. 8+ hex chars)
    if re.match(r"^[a-f0-9]{8,}$", id_str, re.IGNORECASE):
        return False

    return True


def is_stable_class(cls_str: str) -> bool:
    """Checks whether a CSS class name is stable (not Tailwind arbitrary or CSS module hash)."""
    if not cls_str or not isinstance(cls_str, str):
        return False
    cls_str = cls_str.strip()
    if len(cls_str) < 2 or len(cls_str) > 50:
        return False

    # Tailwind special characters
    if any(c in cls_str for c in "[]/:%"):
        return False

    # CSS module / styled-components hashes e.g. css-1a2b3c, sc-bdVaJa, module__3x4y
    if re.match(r"^css-[a-z0-9]+", cls_str, re.IGNORECASE):
        return False
    if re.match(r"^sc-[a-z0-9]+", cls_str, re.IGNORECASE):
        return False
    if re.search(r"__[a-z0-9]{5,}", cls_str, re.IGNORECASE):
        return False
    if re.match(r"^[a-z0-9]{6,12}$", cls_str, re.IGNORECASE) and not re.search(r"[-_]", cls_str) and re.search(r"\d", cls_str):
        return False

    return True


class SelectorEngine:
    """
    Intelligent element locator and selector optimizer.
    Generates candidate selectors from element attributes and scores them.
    Also provides live page multi-strategy location with semantic fallbacks.
    """

    TEST_ATTRS = [
        "data-testid", "data-test-id", "data-test", "data-cy",
        "data-qa", "data-e2e", "data-automation", "data-id"
    ]

    @staticmethod
    def generate_candidates(element_info: Dict[str, Any]) -> List[SelectorCandidate]:
        """
        Generates candidate selectors from rich element dictionary.
        element_info may include: tag, id, classes, name, type, value, placeholder,
        aria_label, role, text, test_id, attributes, form_label, xpath, css_path.
        """
        candidates: List[SelectorCandidate] = []
        tag = (element_info.get("tag") or element_info.get("tagName") or "").lower().strip() or "*"
        attributes = element_info.get("attributes", {}) or {}

        # 1. Test IDs (Highest Priority for Playwright/E2E testing)
        for attr in SelectorEngine.TEST_ATTRS:
            val = element_info.get(attr) or attributes.get(attr)
            if val and isinstance(val, str) and val.strip():
                clean_val = val.strip()
                candidates.append(SelectorCandidate(
                    strategy="test_id",
                    selector=f'[{attr}="{clean_val}"]',
                    score=98,
                    explanation=f"Explicit automation test attribute '{attr}'."
                ))
                break

# 1b. Custom data-* attributes
        for attr_k, attr_v in attributes.items():
            if attr_k.startswith("data-") and attr_k not in SelectorEngine.TEST_ATTRS:
                if isinstance(attr_v, str) and attr_v.strip() and len(attr_v) < 60:
                    clean_v = attr_v.strip()
                    candidates.append(SelectorCandidate(
                        strategy="custom_data_attr",
                        selector=f'[{attr_k}="{clean_v}"]',
                        score=86,
                        explanation=f"Custom data attribute '{attr_k}'."
                    ))
                    break

        # 2. Stable ID
        el_id = element_info.get("id") or attributes.get("id") or ""
        if el_id and is_stable_id(el_id):
            candidates.append(SelectorCandidate(
                strategy="id",
                selector=f"#{el_id}",
                score=92,
                explanation=f"Unique verified stable ID '#{el_id}'."
            ))

        # 3. Accessibility / ARIA / Role
        role = element_info.get("role") or attributes.get("role") or ""
        aria_label = element_info.get("aria_label") or element_info.get("aria-label") or attributes.get("aria-label") or ""
        name_attr = element_info.get("name") or attributes.get("name") or ""
        placeholder = element_info.get("placeholder") or attributes.get("placeholder") or ""
        text = (element_info.get("text") or element_info.get("innerText") or "").strip()

        if role and (name_attr or aria_label or text):
            accessible_name = aria_label or text or name_attr
            if accessible_name and len(accessible_name) <= 40:
                clean_name = accessible_name.replace('"', '\\"')
                candidates.append(SelectorCandidate(
                    strategy="role",
                    selector=f'role={role}[name="{clean_name}"]',
                    score=90,
                    explanation=f"Semantic ARIA role '{role}' with accessible name."
                ))

        if aria_label and len(aria_label) <= 50:
            clean_aria = aria_label.replace('"', '\\"')
            candidates.append(SelectorCandidate(
                strategy="aria",
                selector=f'[aria-label="{clean_aria}"]',
                score=88,
                explanation="Accessible aria-label attribute."
            ))

        if placeholder and len(placeholder) <= 50:
            clean_p = placeholder.replace('"', '\\"')
            prefix = tag if tag != "*" else "input"
            candidates.append(SelectorCandidate(
                strategy="placeholder",
                selector=f'{prefix}[placeholder="{clean_p}"]',
                score=86,
                explanation="Form input placeholder attribute."
            ))

        # 4. Form Label Association
        form_label = element_info.get("form_label") or element_info.get("label") or ""
        if form_label and len(form_label) <= 50 and tag in ("input", "select", "textarea"):
            clean_lbl = form_label.replace('"', '\\"').replace("*", "").strip()
            if clean_lbl:
                candidates.append(SelectorCandidate(
                    strategy="label",
                    selector=f'label:has-text("{clean_lbl}") ~ {tag}, label:has-text("{clean_lbl}") {tag}',
                    score=85,
                    explanation=f"Label-bound input associated with '{clean_lbl}'."
                ))

        # 5. Form Name Attribute
        if name_attr and is_stable_id(name_attr):
            prefix = tag if tag != "*" else "input"
            candidates.append(SelectorCandidate(
                strategy="name",
                selector=f'{prefix}[name="{name_attr}"]',
                score=84,
                explanation=f"Form control name attribute '{name_attr}'."
            ))

        # 6. Text Matching for Interactive Elements (Buttons, Links, Tabs)
        if text and len(text) <= 40 and "\n" not in text:
            clean_text = text.replace('"', '\\"')
            if tag in ("button", "a", "summary", "option") or role in ("button", "tab", "link"):
                candidates.append(SelectorCandidate(
                    strategy="text",
                    selector=f'{tag}:has-text("{clean_text}")' if tag != "*" else f':text("{clean_text}")',
                    score=82,
                    explanation=f"Text-matched interactive element with text '{clean_text}'."
                ))

        # 7. Semantic Class Combination
        classes = element_info.get("classes") or []
        if isinstance(classes, str):
            classes = classes.split()
        stable_classes = [c for c in classes if is_stable_class(c)]
        if stable_classes and tag != "*":
            cls_selector = f"{tag}." + ".".join(stable_classes[:2])
            candidates.append(SelectorCandidate(
                strategy="class",
                selector=cls_selector,
                score=70,
                explanation="Semantic stable CSS class combination."
            ))

        # 8. XPath
        xpath = element_info.get("xpath") or ""
        if xpath:
            candidates.append(SelectorCandidate(
                strategy="xpath",
                selector=xpath if xpath.startswith("xpath=") else f"xpath={xpath}",
                score=65,
                explanation="Structural XPath locator."
            ))

        # 9. Full CSS Path / Selector
        css_path = element_info.get("css_path") or element_info.get("selector") or ""
        if css_path:
            candidates.append(SelectorCandidate(
                strategy="css",
                selector=css_path,
                score=55,
                explanation="CSS path fallback."
            ))

        # Sort candidates by score descending
        candidates.sort(key=lambda c: c.score, reverse=True)
        return candidates

    @staticmethod
    def get_optimized_selector(candidates: List[SelectorCandidate]) -> SelectorCandidate:
        """Returns the highest-scoring candidate, or a default fallback."""
        if candidates:
            return candidates[0]
        return SelectorCandidate(
            strategy="fallback",
            selector="body",
            score=0,
            explanation="Default fallback."
        )

    # Alias for convenience
    pick_optimal = get_optimized_selector

    @staticmethod
    def derive_semantic_candidates(raw_selector: str) -> List[str]:
        """
        Derives resilient alternative selectors from a raw string selector.
        Used when a step was recorded with a single selector string.
        """
        if not raw_selector or not isinstance(raw_selector, str):
            return []

        raw_selector = raw_selector.strip()
        candidates: List[str] = []

        # Split comma-separated alternatives
        for sub in raw_selector.split(","):
            s = sub.strip()
            if s and s not in candidates:
                candidates.append(s)

        # Extract :has-text("...")
        label_match = re.search(r':has-text\("([^"]+)"\)', raw_selector)
        if label_match:
            lbl = label_match.group(1).replace("*", "").strip()
            alts = [
                f'label:has-text("{lbl}") ~ input',
                f'label:has-text("{lbl}") input',
                f'label:has-text("{lbl}") + input',
                f'button:has-text("{lbl}")',
                f'a:has-text("{lbl}")',
                f'input[type="submit"][value="{lbl}" i]',
                f'input[value="{lbl}" i]',
                f'[placeholder*="{lbl}" i]',
                f'[aria-label*="{lbl}" i]',
                f'input[name*="{lbl.lower()}"]',
                f'text="{lbl}"',
            ]
            for a in alts:
                if a not in candidates:
                    candidates.append(a)

        # Extract placeholder
        place_match = re.search(r'\[placeholder\*?="([^"]+)"\]', raw_selector)
        if place_match:
            p_val = place_match.group(1).strip()
            alts = [
                f'[placeholder*="{p_val}" i]',
                f'input[placeholder*="{p_val}" i]',
                f'label:has-text("{p_val}") ~ input',
            ]
            for a in alts:
                if a not in candidates:
                    candidates.append(a)

        # Extract aria-label
        aria_match = re.search(r'\[aria-label\*?="([^"]+)"\]', raw_selector)
        if aria_match:
            a_val = aria_match.group(1).strip()
            alts = [
                f'[aria-label*="{a_val}" i]',
                f'[aria-label="{a_val}"]',
            ]
            for a in alts:
                if a not in candidates:
                    candidates.append(a)

        # Extract name
        name_match = re.search(r'\[name\*?="([^"]+)"\]', raw_selector)
        if name_match:
            n_val = name_match.group(1).strip()
            alts = [
                f'input[name="{n_val}"]',
                f'[name="{n_val}"]',
                f'select[name="{n_val}"]',
            ]
            for a in alts:
                if a not in candidates:
                    candidates.append(a)

        # Extract data-testid
        test_match = re.search(r'\[data-testid\*?="([^"]+)"\]', raw_selector)
        if test_match:
            t_val = test_match.group(1).strip()
            alts = [
                f'[data-testid="{t_val}"]',
                f'[data-test-id="{t_val}"]',
            ]
            for a in alts:
                if a not in candidates:
                    candidates.append(a)

        return candidates

    @staticmethod
    async def locate_optimal(page, selector_or_candidates, timeout: int = 10000) -> str:
        """
        Asynchronously locates the element on the live Playwright page.
        Tries primary candidates first; if timeout occurs, falls back across semantic alternatives.
        Returns the winning working selector.
        """
        if not selector_or_candidates:
            raise ValueError("Selector or candidates list is empty.")

        if isinstance(selector_or_candidates, list):
            candidates = [c.selector if isinstance(c, SelectorCandidate) else str(c) for c in selector_or_candidates]
        else:
            candidates = SelectorEngine.derive_semantic_candidates(str(selector_or_candidates))

        if not candidates:
            candidates = [str(selector_or_candidates)]

        per_candidate_timeout = min(max(timeout // len(candidates), 1500), 4000)

        # Attempt to wait for selector on each candidate
        for cand in candidates:
            try:
                await page.wait_for_selector(cand, timeout=per_candidate_timeout)
                return cand
            except Exception:
                continue

        # Final attempt with full remaining timeout on the first candidate
        primary = candidates[0]
        await page.wait_for_selector(primary, timeout=timeout)
        return primary
