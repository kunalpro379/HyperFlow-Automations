"""
Selector Engine Facade
Delegates candidate generation, scoring, similarity matching, and live validation
to the centralized optimization engine in `engine/BrowserAutomation/selectors/`.
"""
import sys
from pathlib import Path

_REPO_ROOT = str(Path(__file__).resolve().parents[5])
if _REPO_ROOT not in sys.path:
    sys.path.insert(0, _REPO_ROOT)

from engine.BrowserAutomation.selectors import (  # noqa: E402
    TEST_ATTRS,
    STRATEGY_SCORES,
    is_stable_id,
    is_stable_class,
    SelectorCandidate,
    CandidateGenerator,
    SelectorOptimizer,
)


class SelectorEngine:
    """Backward-compatible facade over engine.BrowserAutomation.selectors."""

    TEST_ATTRS = list(TEST_ATTRS)

    @staticmethod
    def generate_candidates(element_info):
        return CandidateGenerator.generate(element_info)

    @staticmethod
    def get_optimized_selector(candidates):
        if candidates:
            return candidates[0]
        return SelectorCandidate(strategy="fallback", selector="body", score=0, explanation="Default fallback.")

    pick_optimal = get_optimized_selector

    @staticmethod
    def derive_semantic_candidates(raw_selector: str):
        return CandidateGenerator.derive_semantic_candidates(raw_selector)

    @staticmethod
    async def locate_optimal(page, selector_or_candidates, timeout: int = 10000) -> str:
        return await SelectorOptimizer.locate_optimal(page, selector_or_candidates, timeout=timeout)
