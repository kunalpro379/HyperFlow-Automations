"""
Windows Automation Module
Provides desktop application automation, UI element inspection, mouse/keyboard control, and a worker server.
"""

from .desktop_automation import DesktopAutomationEngine
from .desktop_picker import DesktopElementPicker

__all__ = ["DesktopAutomationEngine", "DesktopElementPicker"]
