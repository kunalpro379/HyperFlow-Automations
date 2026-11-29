"""Selector stability rules and strategy weights."""
import re

TEST_ATTRS = (
    "data-testid",
    "data-test-id",
    "data-test",
    "data-cy",
    "data-qa",
    "data-e2e",
    "data-automation",
    "data-id",
)

STRATEGY_SCORES = {
    "test_id": 98,
    "role": 95,
    "label": 92,
    "id": 90,
    "aria": 88,
    "placeholder": 86,
    "custom_data_attr": 86,
    "name": 84,
    "text": 82,
    "type_value": 78,
    "data_attr": 76,
    "class": 72,
    "scoped": 70,
    "rel_xpath": 60,
    "xpath": 58,
    "css": 55,
    "css_path": 50,
    "abs_xpath": 30,
}

_DYNAMIC_ID_PATTERNS = (
    r"-\d+$", r"_\d+$", r"^\d+", r"\d{4,}",
    r"^_r_[0-9a-zA-Z_-]*_?$", r"^«r[0-9a-z]+»$", r"^_[a-z0-9]{1,8}_?$",
    r"^id[-_]?\d+", r"^ember\d+", r"^input[-_]?\d+", r"^btn[-_]?\d+",
    r"^component[-_]?", r"^guid[-_]?", r"^chakra[-_]?", r"^headlessui[-_]?",
    r"^radix[-_]?", r"^reach[-_]?", r"^react-aria[-_]?", r"^floating[-_]?",
    r"^rc[-_]?[a-z0-9]*\d", r"^mui[-_]?", r"^css[-_]?", r"^jsx[-_]?", r"^ng[-_]?", r"^v[-_]?\d+",
)

_UTILITY_CLASS_PATTERNS = (
    r"^(flex|inline-flex|grid|inline-grid|block|inline-block|inline|hidden|contents|table)$",
    r"^(relative|absolute|fixed|sticky|static)$",
    r"^(items|justify|content|self|place)-(start|end|center|between|around|evenly|stretch|baseline)$",
    r"^(flex)-(row|col|wrap|nowrap|1|auto|initial|none|grow|shrink)",
    r"^(w|h|min-w|min-h|max-w|max-h|size)-",
    r"^(p|px|py|pt|pb|pl|pr|ps|pe|m|mx|my|mt|mb|ml|mr|ms|me|gap|space-[xy])-",
    r"^(bg|text|font|leading|tracking|border|rounded|shadow|opacity|z|overflow|cursor|select|pointer-events|transition|duration|ease|animate|top|right|bottom|left|inset)-",
    r"^(rounded|border|shadow|truncate|underline|uppercase|lowercase|capitalize|antialiased)$",
    r"^(d-flex|d-block|d-none|d-grid|col-|row-|container(-fluid)?|sr-only)$",
)


def is_stable_id(id_str: str) -> bool:
    """Checks whether an HTML id is stable (not auto-generated/dynamic)."""
    if not id_str or not isinstance(id_str, str):
        return False
    id_str = id_str.strip()
    if len(id_str) < 2 or len(id_str) > 60:
        return False
    if re.search(r":r[0-9a-z]+:", id_str, re.IGNORECASE):
        return False
    if re.search(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", id_str, re.IGNORECASE):
        return False
    for pat in _DYNAMIC_ID_PATTERNS:
        if re.search(pat, id_str, re.IGNORECASE):
            return False
    if re.match(r"^[a-f0-9]{8,}$", id_str, re.IGNORECASE):
        return False
    return True


def is_stable_class(cls_str: str) -> bool:
    """Checks whether a CSS class name is stable (not Tailwind/utility/CSS-module hash)."""
    if not cls_str or not isinstance(cls_str, str):
        return False
    cls_str = cls_str.strip()
    if len(cls_str) < 2 or len(cls_str) > 50:
        return False
    if any(c in cls_str for c in "[]/:%!"):
        return False
    if re.match(r"^(css|sc|emotion|styled)-[a-z0-9]+", cls_str, re.IGNORECASE):
        return False
    if re.search(r"__[a-z0-9]{5,}", cls_str, re.IGNORECASE):
        return False
    if re.match(r"^[a-z0-9]{6,12}$", cls_str, re.IGNORECASE) and not re.search(r"[-_]", cls_str) and re.search(r"\d", cls_str):
        return False
    for pat in _UTILITY_CLASS_PATTERNS:
        if re.match(pat, cls_str):
            return False
    return True


def score_stability_adjustment(selector: str) -> tuple[int, bool, str]:
    """
    Computes a penalty and fragility flag for brittle selectors such as
    React 19 dynamic IDs (#_r_pr_), deep positional div chains, and :nth-of-type.
    Returns (penalty_points, is_fragile, reason).
    """
    if not selector or not isinstance(selector, str):
        return 0, True, "Empty selector"

    penalty = 0
    reasons = []

    # Check every #id token inside selector
    for m in re.finditer(r"#([A-Za-z0-9_:-]+)", selector):
        ident = m.group(1)
        if not is_stable_id(ident):
            penalty += 60
            reasons.append(f"dynamic ID #{ident}")

    nth_hits = len(re.findall(r":nth-(?:of-type|child)\(", selector))
    if nth_hits:
        penalty += 22 * nth_hits
        reasons.append(f"{nth_hits}x positional pseudo-class")

    div_hops = len(re.findall(r">\s*div(?:\b|:|\s|$)", selector, re.IGNORECASE))
    if div_hops >= 2:
        penalty += 12 * div_hops
        reasons.append(f"{div_hops}x bare div chain")

    if selector.startswith("/html/") or selector.startswith("xpath=/html/"):
        penalty += 40
        reasons.append("absolute XPath")

    fragile = penalty >= 22
    return penalty, fragile, "; ".join(reasons)


def is_fragile_selector(selector: str) -> bool:
    """True if selector relies on dynamic IDs, positional nth indices, or deep div paths."""
    _, fragile, _ = score_stability_adjustment(selector)
    return fragile
