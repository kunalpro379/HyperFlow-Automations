"""Multi-strategy selector candidate generator and semantic fallback deriver."""
import re
from dataclasses import dataclass, asdict
from typing import List, Dict, Any
from .rules import (
    TEST_ATTRS,
    STRATEGY_SCORES,
    is_stable_id,
    is_stable_class,
    score_stability_adjustment,
)


@dataclass
class SelectorCandidate:
    strategy: str
    selector: str
    score: int
    is_unique: bool = False
    match_count: int = 1
    explanation: str = ""
    fragile: bool = False

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


class CandidateGenerator:
    """Generates scored candidate selectors from element metadata or raw selectors."""

    @staticmethod
    def generate(element_info: Dict[str, Any]) -> List[SelectorCandidate]:
        candidates: List[SelectorCandidate] = []
        tag = (element_info.get("tag") or element_info.get("tagName") or "").lower().strip() or "*"
        attributes = element_info.get("attributes") or element_info.get("allAttributes") or {}

        # 1. Automation test IDs
        for attr in TEST_ATTRS:
            val = element_info.get(attr) or element_info.get("testId") or attributes.get(attr)
            if val and isinstance(val, str) and val.strip():
                clean_val = val.strip().replace('"', '\\"')
                candidates.append(SelectorCandidate(
                    strategy="test_id",
                    selector=f'[{attr}="{clean_val}"]',
                    score=STRATEGY_SCORES["test_id"],
                    explanation=f"Explicit automation test attribute '{attr}'.",
                ))
                break

        # 2. Stable ID
        el_id = element_info.get("id") or attributes.get("id") or ""
        if el_id and is_stable_id(el_id):
            candidates.append(SelectorCandidate(
                strategy="id",
                selector=f"#{el_id}",
                score=STRATEGY_SCORES["id"],
                explanation=f"Unique verified stable ID '#{el_id}'.",
            ))

        # 3. ARIA Role + Accessible Name
        role = element_info.get("role") or attributes.get("role") or ""
        aria_label = element_info.get("aria_label") or element_info.get("ariaLabel") or attributes.get("aria-label") or ""
        name_attr = element_info.get("name") or attributes.get("name") or ""
        placeholder = element_info.get("placeholder") or attributes.get("placeholder") or ""
        text = (element_info.get("text") or element_info.get("innerText") or "").strip()

        if role and (aria_label or text or name_attr):
            acc_name = (element_info.get("accessibleName") or aria_label or text or name_attr).strip()
            if acc_name and len(acc_name) <= 45:
                clean_name = acc_name.replace('"', '\\"')
                candidates.append(SelectorCandidate(
                    strategy="role",
                    selector=f'role={role}[name="{clean_name}"]',
                    score=STRATEGY_SCORES["role"],
                    explanation=f"Semantic ARIA role '{role}' with accessible name.",
                ))

        if aria_label and len(aria_label) <= 60:
            clean_aria = aria_label.replace('"', '\\"')
            candidates.append(SelectorCandidate(
                strategy="aria",
                selector=f'[aria-label="{clean_aria}"]',
                score=STRATEGY_SCORES["aria"],
                explanation="Accessible aria-label attribute.",
            ))

        # 4. Form Label & Placeholder & Name
        form_label = element_info.get("form_label") or element_info.get("formInfo", {}).get("label") or element_info.get("label") or ""
        if form_label and len(form_label) <= 50 and tag in ("input", "select", "textarea"):
            clean_lbl = form_label.replace('"', '\\"').replace("*", "").strip()
            if clean_lbl:
                candidates.append(SelectorCandidate(
                    strategy="label",
                    selector=f'label:has-text("{clean_lbl}") ~ {tag}, label:has-text("{clean_lbl}") {tag}',
                    score=STRATEGY_SCORES["label"],
                    explanation=f"Label-bound input associated with '{clean_lbl}'.",
                ))

        if placeholder and len(placeholder) <= 50:
            prefix = tag if tag != "*" else "input"
            candidates.append(SelectorCandidate(
                strategy="placeholder",
                selector=f'{prefix}[placeholder="{placeholder.replace(chr(34), chr(92) + chr(34))}"]',
                score=STRATEGY_SCORES["placeholder"],
                explanation="Form input placeholder attribute.",
            ))

        if name_attr and is_stable_id(name_attr):
            prefix = tag if tag != "*" else "input"
            candidates.append(SelectorCandidate(
                strategy="name",
                selector=f'{prefix}[name="{name_attr}"]',
                score=STRATEGY_SCORES["name"],
                explanation=f"Form control name attribute '{name_attr}'.",
            ))

        # 5. Interactive Text
        if text and len(text) <= 40 and "\n" not in text:
            if tag in ("button", "a", "summary", "option") or role in ("button", "tab", "link"):
                clean_text = text.replace('"', '\\"')
                sel = f'{tag}:has-text("{clean_text}")' if tag != "*" else f':text("{clean_text}")'
                candidates.append(SelectorCandidate(
                    strategy="text",
                    selector=sel,
                    score=STRATEGY_SCORES["text"],
                    explanation=f"Interactive text match '{clean_text}'.",
                ))

        # 6. Custom data-* attribute
        for attr_k, attr_v in attributes.items():
            if attr_k.startswith("data-") and attr_k not in TEST_ATTRS:
                if isinstance(attr_v, str) and attr_v.strip() and len(attr_v) < 60:
                    candidates.append(SelectorCandidate(
                        strategy="custom_data_attr",
                        selector=f'[{attr_k}="{attr_v.strip()}"]',
                        score=STRATEGY_SCORES["custom_data_attr"],
                        explanation=f"Custom data attribute '{attr_k}'.",
                    ))
                    break

        # 7. Stable CSS Classes
        classes = element_info.get("classes") or []
        if isinstance(classes, str):
            classes = classes.split()
        stable_classes = [c for c in classes if is_stable_class(c)]
        if stable_classes and tag != "*":
            candidates.append(SelectorCandidate(
                strategy="class",
                selector=f"{tag}." + ".".join(stable_classes[:2]),
                score=STRATEGY_SCORES["class"],
                explanation="Semantic stable CSS class combination.",
            ))

        # 8. XPath & CSS Path Fallbacks
        xpath = element_info.get("xpath") or ""
        if xpath:
            candidates.append(SelectorCandidate(
                strategy="xpath",
                selector=xpath if xpath.startswith("xpath=") else f"xpath={xpath}",
                score=STRATEGY_SCORES["xpath"],
                explanation="Structural XPath locator.",
            ))

        css_path = element_info.get("css_path") or element_info.get("selector") or ""
        if css_path:
            pen, frag, reason = score_stability_adjustment(css_path)
            candidates.append(SelectorCandidate(
                strategy="css",
                selector=css_path,
                score=max(5, STRATEGY_SCORES["css"] - pen),
                explanation=f"CSS path fallback{' (' + reason + ')' if reason else ''}.",
                fragile=frag,
            ))

        # 9. Landmark-anchored candidates from structuralHierarchy if available
        hierarchy = (
            element_info.get("structuralHierarchy")
            or (element_info.get("domContext") or {}).get("structuralHierarchy")
            or []
        )
        if hierarchy:
            candidates.extend(CandidateGenerator.generate_from_hierarchy(hierarchy, element_info))

        # Apply stability adjustments uniformly & deduplicate preserving highest score
        adjusted: List[SelectorCandidate] = []
        for c in candidates:
            pen, frag, _ = score_stability_adjustment(c.selector)
            c.fragile = c.fragile or frag
            c.score = max(1, int(c.score) - pen)
            adjusted.append(c)

        seen = set()
        unique: List[SelectorCandidate] = []
        for c in sorted(adjusted, key=lambda item: (not item.fragile, item.score), reverse=True):
            if c.selector not in seen:
                seen.add(c.selector)
                unique.append(c)
        return unique

    @staticmethod
    def generate_from_hierarchy(
        hierarchy: List[Dict[str, Any]],
        element_info: Dict[str, Any] | None = None,
    ) -> List[SelectorCandidate]:
        """
        Generates landmark-anchored & multi-attribute semantic candidates from
        a structural hierarchy array (avoiding brittle positional div chains).
        """
        if not hierarchy:
            return []

        target = hierarchy[-1]
        tag = (target.get("tag") or "*").lower()
        t_parts: List[tuple[str, str, int, str]] = []

        tid = target.get("testId") or ""
        if tid:
            clean = tid.replace('"', '\\"')
            t_parts.append(("test_id", f'[data-testid="{clean}"]', 98, "Target data-testid"))
        if target.get("id") and target.get("idStable", is_stable_id(target.get("id", ""))):
            t_parts.append(("id", f'#{target["id"]}', 90, "Stable target ID"))
        if target.get("ariaLabel"):
            clean = target["ariaLabel"].replace('"', '\\"')
            t_parts.append(("aria", f'{tag}[aria-label="{clean}"]', 89, "Tag + aria-label"))
        if target.get("placeholder"):
            clean = target["placeholder"].replace('"', '\\"')
            t_parts.append(("placeholder", f'{tag}[placeholder="{clean}"]', 87, "Tag + placeholder"))
        if target.get("name") and is_stable_id(target.get("name", "")):
            clean = target["name"].replace('"', '\\"')
            t_parts.append(("name", f'{tag}[name="{clean}"]', 85, "Tag + name"))
        if target.get("title"):
            clean = target["title"].replace('"', '\\"')
            t_parts.append(("title", f'{tag}[title="{clean}"]', 83, "Tag + title"))
        if target.get("role") and target.get("text") and len(target["text"]) <= 40:
            clean_txt = target["text"].replace('"', '\\"')
            t_parts.append(("role_text", f'[role="{target["role"]}"]:has-text("{clean_txt}")', 86, "Role + text"))
        if target.get("text") and len(target["text"]) <= 40 and "\n" not in target["text"]:
            clean_txt = target["text"].replace('"', '\\"')
            t_parts.append(("text", f'{tag}:has-text("{clean_txt}")', 82, "Tag + text"))
        if target.get("href") and tag == "a" and not str(target["href"]).startswith("#"):
            clean_h = str(target["href"]).replace('"', '\\"')
            t_parts.append(("href", f'a[href="{clean_h}"]', 80, "Link href"))
        t_classes = [c for c in (target.get("classes") or []) if is_stable_class(c)]
        if t_classes and tag != "*":
            t_parts.append(("class", f'{tag}.{".".join(t_classes[:2])}', 73, "Target stable classes"))

        # Multi-attribute conjunction on target itself
        attrs_combo = []
        if target.get("type") and tag == "input":
            attrs_combo.append(f'[type="{target["type"]}"]')
        if target.get("name") and is_stable_id(target.get("name", "")):
            attrs_combo.append(f'[name="{target["name"]}"]')
        if target.get("placeholder"):
            attrs_combo.append(f'[placeholder="{target["placeholder"].replace(chr(34), chr(92) + chr(34))}"]')
        if target.get("ariaLabel"):
            attrs_combo.append(f'[aria-label="{target["ariaLabel"].replace(chr(34), chr(92) + chr(34))}"]')
        if len(attrs_combo) >= 2:
            t_parts.append(("multi_attr", f"{tag}{''.join(attrs_combo[:3])}", 91, "Multi-attribute conjunction"))

        out: List[SelectorCandidate] = []
        for strat, sel, sc, exp in t_parts:
            out.append(SelectorCandidate(strategy=strat, selector=sel, score=sc, explanation=exp))

        # Pair stable ancestors (landmarks / IDs / testids / roles / semantic classes) with target selectors
        ancestors = list(reversed(hierarchy[:-1]))
        target_suffixes = [sel for _, sel, _, _ in t_parts[:5]] or ([f'{tag}[type="{target["type"]}"]'] if target.get("type") else [tag])
        for anc in ancestors:
            anc_anchors = []
            if anc.get("testId"):
                anc_anchors.append((f'[data-testid="{anc["testId"].replace(chr(34), chr(92) + chr(34))}"]', 8))
            if anc.get("id") and anc.get("idStable", is_stable_id(anc.get("id", ""))):
                anc_anchors.append((f'#{anc["id"]}', 8))
            if anc.get("ariaLabel"):
                anc_anchors.append((f'{anc.get("tag", "*").lower()}[aria-label="{anc["ariaLabel"].replace(chr(34), chr(92) + chr(34))}"]', 6))
            anc_tag = (anc.get("tag") or "").lower()
            anc_role = anc.get("role") or ""
            if anc_tag in ("nav", "header", "main", "form", "footer", "aside", "dialog"):
                anc_anchors.append((anc_tag, 4))
            elif anc_role in ("navigation", "banner", "search", "dialog", "toolbar", "main", "form"):
                anc_anchors.append((f'[role="{anc_role}"]', 5))
            anc_cls = [c for c in (anc.get("classes") or []) if is_stable_class(c)]
            if anc_cls and anc_tag:
                anc_anchors.append((f'{anc_tag}.{anc_cls[0]}', 3))

            for anchor, bonus in anc_anchors[:2]:
                for suf in target_suffixes[:3]:
                    if anchor in suf:
                        continue
                    out.append(SelectorCandidate(
                        strategy="landmark_scoped",
                        selector=f"{anchor} {suf}",
                        score=min(94, 78 + bonus),
                        explanation=f"Landmark '{anchor}' + semantic target '{suf}'.",
                    ))
        return out

    @staticmethod
    def derive_semantic_candidates(raw_selector: str) -> List[str]:
        """Derives resilient alternative selectors from a single raw selector string."""
        if not raw_selector or not isinstance(raw_selector, str):
            return []
        raw_selector = raw_selector.strip()
        candidates: List[str] = [s.strip() for s in raw_selector.split(",") if s.strip()]

        label_match = re.search(r':has-text\("([^"]+)"\)', raw_selector)
        if label_match:
            lbl = label_match.group(1).replace("*", "").strip()
            for a in (
                f'label:has-text("{lbl}") ~ input',
                f'label:has-text("{lbl}") input',
                f'button:has-text("{lbl}")',
                f'a:has-text("{lbl}")',
                f'input[type="submit"][value="{lbl}" i]',
                f'[placeholder*="{lbl}" i]',
                f'[aria-label*="{lbl}" i]',
                f'text="{lbl}"',
            ):
                if a not in candidates:
                    candidates.append(a)

        for pattern, builder in (
            (r'\[placeholder\*?="([^"]+)"\]', lambda v: [f'[placeholder*="{v}" i]', f'input[placeholder*="{v}" i]']),
            (r'\[aria-label\*?="([^"]+)"\]', lambda v: [f'[aria-label*="{v}" i]', f'[aria-label="{v}"]']),
            (r'\[name\*?="([^"]+)"\]', lambda v: [f'input[name="{v}"]', f'[name="{v}"]', f'select[name="{v}"]']),
            (r'\[data-testid\*?="([^"]+)"\]', lambda v: [f'[data-testid="{v}"]', f'[data-test-id="{v}"]']),
        ):
            m = re.search(pattern, raw_selector)
            if m:
                for alt in builder(m.group(1).strip()):
                    if alt not in candidates:
                        candidates.append(alt)

        return candidates
