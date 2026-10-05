import logging

logger = logging.getLogger("WindowsAutomation")

try:
    import pyperclip
except ImportError:
    pyperclip = None

class ClipboardMixin:
    def get_clipboard(self) -> dict:
        """Get text from system clipboard."""
        if not pyperclip:
            return {"success": False, "error": "pyperclip is not installed. Run 'pip install pyperclip'."}
        text = pyperclip.paste()
        return {"success": True, "output": text}
        
    def set_clipboard(self, text: str) -> dict:
        """Set text to system clipboard."""
        if not pyperclip:
            return {"success": False, "error": "pyperclip is not installed. Run 'pip install pyperclip'."}
        pyperclip.copy(str(text))
        return {"success": True, "message": "Text copied to clipboard."}
