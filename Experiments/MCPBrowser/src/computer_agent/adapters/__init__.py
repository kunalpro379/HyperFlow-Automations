"""
Computer-use runtime adapters for all tools from awesome-computer-use-ecosystem.
Common interface for Playwright, CUA Driver, UFO, Windows-MCP, Midscene, etc.
"""

from .base import (
    RuntimeAdapter,
    ComputerUseAdapter,
    RuntimeCategory,
    ObservationType,
    ActionRequest,
    ActionResult,
    RuntimeCapabilities,
)
from .registry import (
    RuntimeRegistry,
    RuntimeMetadata,
    get_runtime_registry,
)
from .router import (
    AdaptiveRouter,
    CapabilityMatcher,
)

__all__ = [
    # Base classes
    "RuntimeAdapter",
    "ComputerUseAdapter",
    # Types
    "RuntimeCategory",
    "ObservationType",
    "ActionRequest",
    "ActionResult",
    "RuntimeCapabilities",
    # Registry
    "RuntimeRegistry",
    "RuntimeMetadata",
    "get_runtime_registry",
    # Router
    "AdaptiveRouter",
    "CapabilityMatcher",
]
