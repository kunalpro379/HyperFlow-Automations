"""
Actions Package
Exports ActionRegistry and all categorized action modules.
"""
from .registry import ActionRegistry
from .base import BaseBrowserAction

__all__ = ["ActionRegistry", "BaseBrowserAction"]
