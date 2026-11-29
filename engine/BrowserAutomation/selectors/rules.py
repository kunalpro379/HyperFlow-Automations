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
    r"^id[-_]?\d+", r"^ember\d+", r"^input[-_]?\d+", r"^btn[-_]?\d+",
    r"^component[-_]?", r"^guid[-_]?", r"^chakra[-_]?", r"^headlessui[-_]?",
    r"^mui[-_]?", r"^css[-_]?", r"^jsx[-_]?", r"^ng[-_]?", r"^v[-_]?\d+",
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
    """Checks whether a CSS class name is stable (not Tailwind arbitrary or CSS module hash)."""
    if not cls_str or not isinstance(cls_str, str):
        return False
    cls_str = cls_str.strip()
    if len(cls_str) < 2 or len(cls_str) > 50:
        return False
    if any(c in cls_str for c in "[]/:%"):
        return False
    if re.match(r"^(css|sc)-[a-z0-9]+", cls_str, re.IGNORECASE):
        return False
    if re.search(r"__[a-z0-9]{5,}", cls_str, re.IGNORECASE):
        return False
    if re.match(r"^[a-z0-9]{6,12}$", cls_str, re.IGNORECASE) and not re.search(r"[-_]", cls_str) and re.search(r"\d", cls_str):
        return False
    return True
