"""
Agentic Browser Executor
Runs autonomous browser tasks via browser-use with dynamically resolved LLMs.
"""
import asyncio
import concurrent.futures
import json
import logging
from typing import Any, Dict

from ..llm.resolver import LLMResolver

logger = logging.getLogger("AgenticBrowserExecutor")


def _run_coroutine(coro):
    """Safely runs an async coroutine across sync and async contexts."""
    try:
        loop = asyncio.get_running_loop()
    except RuntimeError:
        loop = None

    if loop and loop.is_running():
        with concurrent.futures.ThreadPoolExecutor(max_workers=1) as pool:
            return pool.submit(asyncio.run, coro).result()
    return asyncio.run(coro)


class AgenticBrowserExecutor:
    """
    Executes high-level agentic browsing tasks using LLMs and computer-use / DOM agents.
    """

    def __init__(self):
        self.llm_resolver = LLMResolver()

    def _extract_task(self, payload: Dict[str, Any]) -> str:
        task = payload.get("task") or payload.get("prompt") or ""
        if not task and "inputContext" in payload:
            ctx = payload.get("inputContext", {})
            if ctx:
                last_val = list(ctx.values())[-1]
                if isinstance(last_val, str):
                    task = last_val
                elif isinstance(last_val, dict):
                    task = json.dumps(last_val)
        return task

    @staticmethod
    def _as_bool(value: Any, default: bool) -> bool:
        if isinstance(value, str):
            return value.lower() in ("true", "1", "yes")
        return default if value is None else bool(value)

    def execute(self, node_data: Dict[str, Any]) -> Dict[str, Any]:
        payload = node_data.get("params", node_data)
        task = self._extract_task(payload)

        if not task:
            return {"success": False, "error": "Task description is required for Agentic Browser."}

        headless = self._as_bool(payload.get("headless"), False)
        use_vision = self._as_bool(payload.get("useVision", True), True)
        max_steps = int(payload.get("maxSteps", 25))

        try:
            result = _run_coroutine(
                self._run_agent(task, payload, headless, use_vision, max_steps))
            return {"success": True, "output": result}
        except Exception as e:
            logger.error(f"Error in Agentic Browser: {e}", exc_info=True)
            return {"success": False, "error": str(e)}

    async def _run_agent(
        self,
        task: str,
        payload: Dict[str, Any],
        headless: bool,
        use_vision: bool,
        max_steps: int
    ) -> str:
        try:
            llm, is_gemini = self.llm_resolver.resolve(payload)
        except Exception as e:
            return f"Error setting up LLM for browser agent: {e}"

        try:
            from browser_use import Agent, BrowserProfile, BrowserSession
        except ImportError:
            return "Error: browser-use package is required for Agentic Browser. (pip install browser-use)"

        profile = BrowserProfile(headless=headless)
        session = BrowserSession(browser_profile=profile)

        agent = Agent(
            task=task,
            llm=llm,
            browser_session=session,
            use_vision=False if is_gemini else use_vision,
            max_steps=max_steps
        )

        history = await agent.run()

        try:
            final_res = history.final_result()
            if final_res:
                return final_res
            return str(history)
        except AttributeError:
            return str(history)
