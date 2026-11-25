from __future__ import annotations

import json
import re
from typing import Callable

from Application.Memory.Semantic.Claims import Claim
from Application.Prompts import load_prompt

_VALUE = r"(?P<val>`[^`]+`|[\w./:@-]+)"
_ATTR = r"(?P<attr>[a-z][a-z ]*?)"
_SUBJ = r"(?P<subj>[a-z][\w-]*)"
_PATTERNS: list[tuple[re.Pattern[str], str]] = [
    (re.compile(rf"\bforget the {_ATTR} (?:for|of) {_SUBJ}\b", re.I), "delete"),
    (re.compile(rf"\b(?:moved|changed|switched) the {_ATTR} (?:for|of) {_SUBJ} to {_VALUE}", re.I), "assert"),
    (re.compile(rf"\bthe {_ATTR} (?:for|of) {_SUBJ} (?:is now|is|might be) {_VALUE}", re.I), "assert"),
    (re.compile(rf"\b{_SUBJ}'s {_ATTR} is {_VALUE}", re.I), "assert"),
]
HEDGE_RE = re.compile(r"\b(i think|maybe|might|probably|not sure|i guess)\b", re.I)
TRANSIENT_RE = re.compile(r"\b(just for today|for today|for now|this time|temporarily|right now)\b", re.I)


class RuleFactExtractor:
    def __call__(self, text: str, t: float, source: str = "user") -> list[Claim]:
        claims = []
        for sentence in re.split(r"(?<=[.!?])\s+", text):
            for pattern, kind in _PATTERNS:
                m = pattern.search(sentence)
                if not m:
                    continue
                hedged = bool(HEDGE_RE.search(sentence))
                claims.append(Claim(
                    subject=m["subj"].lower(), attribute=m["attr"].lower().strip(),
                    value=None if kind == "delete" else m["val"].rstrip(".,").strip("`"),
                    t=t, confidence=0.4 if hedged else 0.9,
                    scope="session" if TRANSIENT_RE.search(sentence) else "project",
                    kind=kind, source=source, evidence=sentence))
                break
        return claims


class LLMFactExtractor:
    def __init__(self, complete: Callable[[str], str]) -> None:
        self.complete = complete

    def __call__(self, text: str, t: float, source: str = "user") -> list[Claim]:
        prompt = load_prompt("ExtractFacts.md").format(text=text)
        raw = self.complete(prompt)
        raw = re.sub(r"^```(?:json)?|```$", "", raw.strip(), flags=re.M).strip()
        try:
            items = json.loads(raw)
        except json.JSONDecodeError:
            return []
        claims = []
        for it in items if isinstance(items, list) else []:
            if not isinstance(it, dict) or not isinstance(it.get("subject"), str) \
                    or not isinstance(it.get("attribute"), str):
                continue
            kind = "delete" if it.get("op") == "delete" else "assert"
            value = it.get("value")
            if kind == "assert" and not isinstance(value, str):
                continue
            conf = it.get("confidence", 0.7)
            conf = min(1.0, max(0.0, float(conf))) if isinstance(conf, (int, float)) else 0.7
            claims.append(Claim(it["subject"].lower(), it["attribute"].lower(),
                                value if kind == "assert" else None,
                                t, conf, "project", kind, source, text))
        return claims
