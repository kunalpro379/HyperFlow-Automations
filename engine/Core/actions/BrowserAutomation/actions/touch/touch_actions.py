"""
Touch & Mobile Actions
Provides mobile/touch gesture actions: tap, swipe, pinch, long press, touch scroll.
"""
from typing import Dict, Any
from ..base import BaseBrowserAction


class TapAction(BaseBrowserAction):
    action_type = "tap"
    category = "touch"
    description = "Perform a touch tap on an element."
    schema = {
        "selector": {"type": "string", "description": "Element selector (CSS, XPath, aria-label, text, etc.)"},
        "x": {"type": "number", "description": "X coordinate offset within element"},
        "y": {"type": "number", "description": "Y coordinate offset within element"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        x = data.get("x", 0)
        y = data.get("y", 0)
        pos = {"x": x, "y": y} if (x or y) else None
        await page.tap(selector, position=pos)
        return {"success": True, "action": self.action_type, "selector": selector}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        selector = data.get("selector", "")
        x = data.get("x", 0)
        y = data.get("y", 0)
        escaped = selector.replace('"', '\\"')
        loc = f'page.locator("{escaped}")'
        if x or y:
            return f'# Tap element\n{prefix}{loc}.tap(position={{"x": {x}, "y": {y}}})'
        return f'# Tap element\n{prefix}{loc}.tap()'


class SwipeAction(BaseBrowserAction):
    action_type = "swipe"
    category = "touch"
    description = "Perform a swipe gesture from a start point to an end point on the page."
    schema = {
        "startX": {"type": "number", "description": "Starting X coordinate of the swipe"},
        "startY": {"type": "number", "description": "Starting Y coordinate of the swipe"},
        "endX": {"type": "number", "description": "Ending X coordinate of the swipe"},
        "endY": {"type": "number", "description": "Ending Y coordinate of the swipe"},
        "steps": {"type": "integer", "description": "Number of intermediate steps for smoothness (default: 10)"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        start_x = float(data.get("startX", 0))
        start_y = float(data.get("startY", 0))
        end_x = float(data.get("endX", 0))
        end_y = float(data.get("endY", 0))
        steps = int(data.get("steps", 10))
        await page.touchscreen.tap(start_x, start_y)
        step_x = (end_x - start_x) / steps
        step_y = (end_y - start_y) / steps
        for i in range(1, steps + 1):
            await page.evaluate(
                f"document.dispatchEvent(new TouchEvent('touchmove', {{bubbles:true, touches:[new Touch({{identifier:1,target:document.body,clientX:{start_x + step_x*i},clientY:{start_y + step_y*i}}})]}}));"
            )
        await page.touchscreen.tap(end_x, end_y)
        return {"success": True, "action": self.action_type, "from": {"x": start_x, "y": start_y}, "to": {"x": end_x, "y": end_y}}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        sx = data.get("startX", 0)
        sy = data.get("startY", 0)
        ex = data.get("endX", 0)
        ey = data.get("endY", 0)
        steps = data.get("steps", 10)
        return (
            f"# Swipe from ({sx},{sy}) to ({ex},{ey})\n"
            f"{prefix}page.touchscreen.tap({sx}, {sy})\n"
            f"# Simulate {steps}-step swipe gesture via JS touch events"
        )


class PinchAction(BaseBrowserAction):
    action_type = "pinch"
    category = "touch"
    description = "Simulate a pinch-zoom gesture on a target element (zoom in or out)."
    schema = {
        "selector": {"type": "string", "description": "Element selector (CSS, XPath, aria-label, text, etc.)"},
        "scale": {"type": "number", "description": "Scale factor: >1 to zoom in, <1 to zoom out (default: 1.5)"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        scale = float(data.get("scale", 1.5))
        # Simulate pinch via JS wheel event with ctrlKey (browser-standard zoom gesture)
        await page.eval_on_selector(
            selector,
            f"""el => {{
                const rect = el.getBoundingClientRect();
                const cx = rect.left + rect.width / 2;
                const cy = rect.top + rect.height / 2;
                const delta = {-100 if scale > 1 else 100};
                el.dispatchEvent(new WheelEvent('wheel', {{
                    bubbles: true, cancelable: true,
                    clientX: cx, clientY: cy,
                    deltaY: delta, ctrlKey: true
                }}));
            }}"""
        )
        return {"success": True, "action": self.action_type, "selector": selector, "scale": scale}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        selector = data.get("selector", "")
        scale = data.get("scale", 1.5)
        escaped = selector.replace('"', '\\"')
        delta = -100 if scale > 1 else 100
        return (
            f'# Pinch gesture on element (scale={scale})\n'
            f'{prefix}page.locator("{escaped}").evaluate("""el => {{\n'
            f'    const rect = el.getBoundingClientRect();\n'
            f'    el.dispatchEvent(new WheelEvent("wheel", {{bubbles:true,deltaY:{delta},ctrlKey:true,clientX:rect.left+rect.width/2,clientY:rect.top+rect.height/2}}))\n'
            f'}}""")'
        )


class LongPressAction(BaseBrowserAction):
    action_type = "long_press"
    category = "touch"
    description = "Perform a long press (touch and hold) on a target element."
    schema = {
        "selector": {"type": "string", "description": "Element selector (CSS, XPath, aria-label, text, etc.)"},
        "duration": {"type": "integer", "description": "Duration of the long press in milliseconds (default: 1000)"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        duration = int(data.get("duration", 1000))
        await page.eval_on_selector(
            selector,
            """el => {
                const rect = el.getBoundingClientRect();
                const cx = rect.left + rect.width / 2;
                const cy = rect.top + rect.height / 2;
                const touch = new Touch({identifier: 1, target: el, clientX: cx, clientY: cy});
                el.dispatchEvent(new TouchEvent('touchstart', {bubbles: true, touches: [touch]}));
            }"""
        )
        await page.wait_for_timeout(duration)
        await page.eval_on_selector(
            selector,
            """el => {
                el.dispatchEvent(new TouchEvent('touchend', {bubbles: true, touches: []}));
            }"""
        )
        return {"success": True, "action": self.action_type, "selector": selector, "duration_ms": duration}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        selector = data.get("selector", "")
        duration = data.get("duration", 1000)
        escaped = selector.replace('"', '\\"')
        return (
            f'# Long press element for {duration}ms\n'
            f'{prefix}page.locator("{escaped}").dispatch_event("touchstart")\n'
            f'{prefix}page.wait_for_timeout({duration})\n'
            f'{prefix}page.locator("{escaped}").dispatch_event("touchend")'
        )


class TouchScrollAction(BaseBrowserAction):
    action_type = "touch_scroll"
    category = "touch"
    description = "Perform a touch-based scroll gesture on an element or the page."
    schema = {
        "selector": {"type": "string", "description": "Element selector to scroll within (optional, scrolls page if omitted)"},
        "deltaX": {"type": "number", "description": "Horizontal scroll delta in pixels (default: 0)"},
        "deltaY": {"type": "number", "description": "Vertical scroll delta in pixels (default: 300)"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        selector = await self.resolve_selector(page, data)
        delta_x = float(data.get("deltaX", 0))
        delta_y = float(data.get("deltaY", 300))
        if selector:
            await page.eval_on_selector(
                selector,
                f"el => el.scrollBy({delta_x}, {delta_y})"
            )
        else:
            await page.evaluate(f"window.scrollBy({delta_x}, {delta_y})")
        await page.wait_for_timeout(300)
        return {"success": True, "action": self.action_type, "selector": selector or "page", "deltaX": delta_x, "deltaY": delta_y}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        selector = data.get("selector", "")
        dx = data.get("deltaX", 0)
        dy = data.get("deltaY", 300)
        if selector:
            escaped = selector.replace('"', '\\"')
            return f'# Touch scroll element\n{prefix}page.locator("{escaped}").evaluate("el => el.scrollBy({dx}, {dy})")'
        return f'# Touch scroll page\n{prefix}page.evaluate("window.scrollBy({dx}, {dy})")'
