"""
Hyperflow BrowserOptimization Package
Central intelligence layer for selector optimization, context-reduced Element Registry (E1..En),
weighted similarity healing, event-to-DSL compilation, versioned site profiles,
and communication with the Chrome Extension and single Base HarnessAgent.
"""
from .service import BrowserOptimizationService, optimization_service

__all__ = ["BrowserOptimizationService", "optimization_service"]
