"""
Console Actions
Provides actions for capturing browser console output, clearing it,
injecting console listeners, and evaluating arbitrary JavaScript expressions.
"""
from typing import Dict, Any, List
from ..base import BaseBrowserAction


class GetConsoleLogsAction(BaseBrowserAction):
    action_type = "get_console_logs"
    category = "console"
    description = "Retrieve all captured browser console log messages (requires listener to be active)."
    schema = {
        "level": {"type": "string", "description": "Filter by log level: 'all', 'log', 'warn', 'error', 'info', 'debug' (default: 'all')"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        level = data.get("level", "all").lower()
        logs: List[str] = []

        async def _capture(msg):
            if level == "all" or msg.type == level:
                logs.append({"type": msg.type, "text": msg.text})

        # Attach a one-time listener for a brief window to collect any pending messages
        page.on("console", _capture)
        await page.wait_for_timeout(500)
        page.remove_listener("console", _capture)

        # Also try reading from the injected __hyperflow_console_logs__ buffer if present
        buffered = await page.evaluate(
            "typeof window.__hyperflow_console_logs__ !== 'undefined' ? window.__hyperflow_console_logs__ : []"
        )
        if buffered:
            logs.extend(buffered)

        return {"success": True, "action": self.action_type, "logs": logs, "count": len(logs)}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        level = data.get("level", "all")
        return (
            f'# Get console logs (level={level})\n'
            f'console_logs = []\n'
            f'page.on("console", lambda msg: console_logs.append({{"type": msg.type, "text": msg.text}}))\n'
            f'{prefix}page.wait_for_timeout(500)'
        )


class ClearConsoleAction(BaseBrowserAction):
    action_type = "clear_console"
    category = "console"
    description = "Clear the injected Hyperflow console log buffer stored on window.__hyperflow_console_logs__."
    schema = {}

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        await page.evaluate(
            "if (typeof window.__hyperflow_console_logs__ !== 'undefined') { window.__hyperflow_console_logs__ = []; }"
        )
        return {"success": True, "action": self.action_type}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        return (
            f"# Clear Hyperflow console log buffer\n"
            f"{prefix}page.evaluate(\"if (window.__hyperflow_console_logs__) {{ window.__hyperflow_console_logs__ = []; }}\")"
        )


class InjectConsoleListenerAction(BaseBrowserAction):
    action_type = "inject_console_listener"
    category = "console"
    description = "Inject a persistent JavaScript listener that buffers all console.log/warn/error calls into window.__hyperflow_console_logs__."
    schema = {
        "levels": {
            "type": "array",
            "description": "List of console levels to capture: ['log', 'warn', 'error', 'info', 'debug'] (default: all)",
        },
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        levels = data.get("levels", ["log", "warn", "error", "info", "debug"])
        levels_js = str(levels)
        await page.evaluate(f"""
            window.__hyperflow_console_logs__ = window.__hyperflow_console_logs__ || [];
            const _levels = {levels_js};
            _levels.forEach(function(lvl) {{
                const orig = console[lvl];
                console[lvl] = function() {{
                    const msg = Array.from(arguments).join(' ');
                    window.__hyperflow_console_logs__.push({{type: lvl, text: msg, ts: Date.now()}});
                    orig.apply(console, arguments);
                }};
            }});
        """)
        return {"success": True, "action": self.action_type, "capturing_levels": levels}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        levels = data.get("levels", ["log", "warn", "error", "info", "debug"])
        return (
            f'# Inject persistent console listener into page\n'
            f'{prefix}page.evaluate("""\n'
            f'    window.__hyperflow_console_logs__ = window.__hyperflow_console_logs__ || [];\n'
            f'    {levels}.forEach(lvl => {{\n'
            f'        const orig = console[lvl];\n'
            f'        console[lvl] = function() {{\n'
            f'            window.__hyperflow_console_logs__.push({{type: lvl, text: Array.from(arguments).join(" ")}});\n'
            f'            orig.apply(console, arguments);\n'
            f'        }};\n'
            f'    }});\n'
            f'""")'
        )


class EvaluateExpressionAction(BaseBrowserAction):
    action_type = "evaluate_expression"
    category = "console"
    description = "Evaluate a JavaScript expression or function in the page context and return the result."
    schema = {
        "expression": {"type": "string", "description": "JavaScript expression or function body to evaluate in the browser context"},
        "selector": {"type": "string", "description": "Optional element selector; if provided, evaluates expression on that element"},
    }

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        expression = data.get("expression", "document.title")
        selector = await self.resolve_selector(page, data)
        if selector:
            result = await page.eval_on_selector(selector, expression)
        else:
            result = await page.evaluate(expression)
        return {"success": True, "action": self.action_type, "result": result}

    def generate_code(self, data: Dict[str, Any], is_async: bool = True) -> str:
        prefix = "await " if is_async else ""
        expression = data.get("expression", "document.title")
        selector = data.get("selector", "")
        escaped_expr = expression.replace('"""', '\\"\\"\\"')
        if selector:
            escaped_sel = selector.replace('"', '\\"')
            return (
                f'# Evaluate JS expression on element\n'
                f'js_result = {prefix}page.locator("{escaped_sel}").evaluate("""{escaped_expr}""")'
            )
        return f'# Evaluate JS expression\njs_result = {prefix}page.evaluate("""{escaped_expr}""")'
