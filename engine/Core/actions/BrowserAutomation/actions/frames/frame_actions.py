"""
Frame Actions
Provides actions for switching between frames/iframes and querying frame state.
"""
from typing import Dict, Any
from ..base import BaseBrowserAction


class SwitchToFrameByIndexAction(BaseBrowserAction):
    action_type = "switch_to_frame_index"
    category = "frames"
    description = "Switch the page context to an iframe identified by its zero-based index."
    schema = {
        "index": {"type": "integer", "description": "Zero-based index of the iframe on the page"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        index = int(data.get("index", 0))
        frames = page.frames
        if index < 0 or index >= len(frames):
            raise ValueError(f"Frame index {index} out of range (0–{len(frames) - 1})")
        frame = frames[index]
        return {"success": True, "action": self.action_type, "frame_index": index, "frame_url": frame.url}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        index = data.get("index", 0)
        return f"# Switch to frame by index {index}\nframe = page.frames[{index}]"


class SwitchToFrameByNameAction(BaseBrowserAction):
    action_type = "switch_to_frame_name"
    category = "frames"
    description = "Switch the page context to an iframe identified by its name attribute."
    schema = {
        "name": {"type": "string", "description": "Value of the iframe's name attribute"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        name = data.get("name", "")
        frame = page.frame(name=name)
        if not frame:
            raise ValueError(f"No frame with name '{name}' found")
        return {"success": True, "action": self.action_type, "frame_name": name, "frame_url": frame.url}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        name = data.get("name", "")
        return f'# Switch to frame by name "{name}"\nframe = page.frame(name="{name}")'


class SwitchToFrameBySelectorAction(BaseBrowserAction):
    action_type = "switch_to_frame_selector"
    category = "frames"
    description = "Switch the page context to an iframe identified by a CSS/XPath selector."
    schema = {
        "selector": {"type": "string", "description": "CSS or XPath selector targeting the iframe element"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        frame_locator = page.frame_locator(selector)
        return {"success": True, "action": self.action_type, "selector": selector}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        selector = data.get("selector", "iframe")
        escaped = selector.replace('"', '\\"')
        return f'# Switch to frame by selector "{selector}"\nframe = page.frame_locator("{escaped}")'


class SwitchToMainFrameAction(BaseBrowserAction):
    action_type = "switch_to_main_frame"
    category = "frames"
    description = "Return focus to the main top-level frame, exiting any nested iframe context."
    schema = {}

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        main_frame = page.main_frame
        return {"success": True, "action": self.action_type, "frame_url": main_frame.url}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        return "# Switch back to main frame\nframe = page.main_frame"


class GetFrameCountAction(BaseBrowserAction):
    action_type = "get_frame_count"
    category = "frames"
    description = "Returns the total number of frames (including iframes) present on the page."
    schema = {}

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        count = len(page.frames)
        frame_urls = [f.url for f in page.frames]
        return {"success": True, "action": self.action_type, "frame_count": count, "frame_urls": frame_urls}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        return "# Get total frame count\nframe_count = len(page.frames)"
