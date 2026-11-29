"""Selector optimization and live Playwright/Extension validation."""
from typing import Any, Dict, List, Optional
from .candidate_generator import CandidateGenerator, SelectorCandidate


class SelectorOptimizer:
    """Scores, ranks, and validates candidate selectors against live pages."""

    @staticmethod
    def optimize(element_info: Dict[str, Any]) -> Dict[str, Any]:
        # Respect already-verified extension candidates if present, merge & re-rank
        pre_candidates = element_info.get("candidates") or []
        generated = CandidateGenerator.generate(element_info)

        merged: Dict[str, SelectorCandidate] = {}
        for item in pre_candidates:
            if isinstance(item, dict) and item.get("selector"):
                sc = SelectorCandidate(
                    strategy=item.get("strategy", "custom"),
                    selector=item["selector"],
                    score=int(item.get("score", 50)),
                    is_unique=bool(item.get("isUnique", item.get("is_unique", False))),
                    match_count=int(item.get("matchCount", item.get("match_count", 1))),
                    explanation=item.get("explanation", ""),
                )
                merged[sc.selector] = sc

        for g in generated:
            if g.selector not in merged or g.score > merged[g.selector].score:
                merged[g.selector] = g

        ranked = sorted(merged.values(), key=lambda c: (c.is_unique, c.score), reverse=True)
        top = ranked[0] if ranked else SelectorCandidate(
            strategy="fallback", selector="body", score=0, explanation="Default fallback."
        )
        return {
            "optimized": top.to_dict(),
            "candidates": [c.to_dict() for c in ranked],
        }

    @staticmethod
    async def validate_on_playwright(page, candidates: List[str], timeout_ms: int = 8000) -> Optional[Dict[str, Any]]:
        """Validates candidates on a live Playwright page, checking uniqueness and visibility."""
        if not candidates:
            return None
        per_timeout = min(max(timeout_ms // len(candidates), 1200), 3500)
        for sel in candidates:
            try:
                loc = page.locator(sel)
                count = await loc.count()
                if count == 1:
                    await loc.first.wait_for(state="visible", timeout=per_timeout)
                    return {"selector": sel, "count": 1, "visible": True, "unique": True}
            except Exception:
                continue

        # Second pass: accept first visible match if unique check failed
        for sel in candidates:
            try:
                loc = page.locator(sel).first
                await loc.wait_for(state="visible", timeout=per_timeout)
                return {"selector": sel, "count": await page.locator(sel).count(), "visible": True, "unique": False}
            except Exception:
                continue
        return None

    @staticmethod
    async def locate_optimal(page, selector_or_candidates: Any, timeout: int = 10000) -> str:
        if not selector_or_candidates:
            raise ValueError("Selector or candidates list is empty.")
        if isinstance(selector_or_candidates, list):
            candidates = [
                c.selector if isinstance(c, SelectorCandidate)
                else (c.get("selector", "") if isinstance(c, dict) else str(c))
                for c in selector_or_candidates
            ]
        else:
            candidates = CandidateGenerator.derive_semantic_candidates(str(selector_or_candidates))

        candidates = [c for c in candidates if c] or [str(selector_or_candidates)]
        found = await SelectorOptimizer.validate_on_playwright(page, candidates, timeout_ms=timeout)
        if found:
            return found["selector"]

        primary = candidates[0]
        await page.wait_for_selector(primary, timeout=timeout)
        return primary
