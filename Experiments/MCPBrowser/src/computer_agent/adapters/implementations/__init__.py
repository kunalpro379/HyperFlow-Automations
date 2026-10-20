"""
Adapter implementations for all runtimes.
Each adapter implements the ComputerUseAdapter protocol.
"""

from .playwright_adapter import PlaywrightAdapter

__all__ = [
    "PlaywrightAdapter",
    # Add more adapters as they're implemented:
    # "CUADriverAdapter",
    # "WindowsMCPAdapter",
    # "UFOAdapter",
    # "MidsceneAdapter",
    # "ScreenpipeAdapter",
    # etc.
]
