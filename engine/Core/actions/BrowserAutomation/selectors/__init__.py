"""
Selector Engine Package
Smart element location, candidate generation, and scoring optimization for browser automation.
"""
from .selector_engine import SelectorEngine, SelectorCandidate, is_stable_id, is_stable_class

__all__ = ["SelectorEngine", "SelectorCandidate", "is_stable_id", "is_stable_class"]
