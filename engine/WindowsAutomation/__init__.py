"""
Windows Automation Module
Provides desktop application automation, UI element inspection, mouse/keyboard control, and a worker server.
"""

from .core.engine import DesktopAutomationEngine
from .core.picker import DesktopElementPicker

__all__ = ["DesktopAutomationEngine", "DesktopElementPicker"]
