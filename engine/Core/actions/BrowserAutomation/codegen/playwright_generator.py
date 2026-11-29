"""
Playwright Code Generator Facade
Re-exports PlaywrightCodeGenerator and SessionCodeRecorder from modular codegen components.
"""
from .locator_formatter import LocatorFormatter
from .action_templates import ActionCodeTemplates
from .script_builder import PlaywrightScriptBuilder
from .session_recorder import SessionCodeRecorder


class PlaywrightCodeGenerator:
    """Facade combining LocatorFormatter, ActionCodeTemplates, and PlaywrightScriptBuilder."""

    _format_selector = staticmethod(LocatorFormatter.format_locator)
    generate_snippet = classmethod(lambda cls, action_type, data, is_async=True: ActionCodeTemplates.generate_snippet(action_type, data, is_async=is_async))
    generate_full_script = classmethod(lambda cls, steps, **kwargs: PlaywrightScriptBuilder.build_full_script(steps, **kwargs))


__all__ = [
    "LocatorFormatter",
    "ActionCodeTemplates",
    "PlaywrightScriptBuilder",
    "PlaywrightCodeGenerator",
    "SessionCodeRecorder",
]
