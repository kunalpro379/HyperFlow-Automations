"""Package marker for BrowserAutomation selectors."""
from .rules import TEST_ATTRS, STRATEGY_SCORES, is_stable_id, is_stable_class
from .candidate_generator import SelectorCandidate, CandidateGenerator
from .optimizer import SelectorOptimizer
from .similarity_matcher import SimilarityMatcher

__all__ = [
    "TEST_ATTRS",
    "STRATEGY_SCORES",
    "is_stable_id",
    "is_stable_class",
    "SelectorCandidate",
    "CandidateGenerator",
    "SelectorOptimizer",
    "SimilarityMatcher",
]
