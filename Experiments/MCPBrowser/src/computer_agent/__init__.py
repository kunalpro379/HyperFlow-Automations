"""
Unified Computer Agent: Desktop + Browser Automation
Plugin-based MCP architecture with LangGraph orchestration.
"""

__version__ = "0.1.0"
__author__ = "Your Team"

from .core.config import Settings, get_settings
from .core.exceptions import ComputerAgentException

__all__ = [
    "Settings",
    "get_settings",
    "ComputerAgentException",
]
