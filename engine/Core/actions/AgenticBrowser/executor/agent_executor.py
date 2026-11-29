"""
Agentic Browser Executor — Powered by Single Base HarnessAgent + BrowserOptimization Engine.
Replaces standalone LLM/browser-use loops with:
  Playwright/Extension E1..En Snapshot -> HarnessAgent Step Plan -> Deterministic Validation & Codegen
"""
import json
import logging
import sys
from pathlib import Path
from typing import Any, Dict, List

_REPO_ROOT = str(Path(__file__).resolve().parents[5])
if _REPO_ROOT not in sys.path:
    sys.path.insert(0, _REPO_ROOT)

from engine.BrowserAutomation import optimization_service  # noqa: E402
from engine.BrowserAutomation.context import DOMFilter, ElementRegistry  # noqa: E402
from engine.BrowserAutomation.selectors import SelectorOptimizer  # noqa: E402
from actions.BrowserAutomation.providers.playwright.session_manager import run_on_session  # noqa: E402
from actions.BrowserAutomation.codegen.playwright_generator import SessionCodeRecorder  # noqa: E402

logger = logging.getLogger("AgenticBrowserExecutor")


class AgenticBrowserExecutor:
    """Executes autonomous browsing goals via HarnessAgents + deterministic Playwright execution."""

    def __init__(self):
        self.recorder = SessionCodeRecorder()

    @staticmethod
    def _extract_task(payload: Dict[str, Any]) -> str:
        task = payload.get("task") or payload.get("prompt") or ""
        if not task and "inputContext" in payload:
            ctx = payload.get("inputContext") or {}
            if ctx:
                last_val = list(ctx.values())[-1]
                task = last_val if isinstance(last_val, str) else json.dumps(last_val)
        return task.strip()

    def execute(self, node_data: Dict[str, Any]) -> Dict[str, Any]:
        payload = node_data.get("params", node_data)
        goal = self._extract_task(payload)
        if not goal:
            return {"success": False, "error": "Task description is required for Agentic Browser."}

        session_id = payload.get("sessionId") or "global_session"
        max_steps = int(payload.get("maxSteps", 12))
        model_name = payload.get("model") or payload.get("upstreamModel")
        start_url = payload.get("url") or ""

        opts = {
            "_channel": payload.get("channel") or "chrome",
            "_user_data_dir": payload.get("userDataDir") or "",
            "_headless": payload.get("headless", None),
            "_open_devtools": bool(payload.get("openDevtools", False)),
        }

        async def _explore(page, _data):
            if start_url:
                u = start_url if start_url.startswith(("http://", "https://")) else f"https://{start_url}"
                await page.goto(u, wait_until="domcontentloaded")
                self.recorder.record_step(session_id, {"type": "browser_navigate", "url": u, "label": f"Go to {u}"})

            history: List[Dict[str, Any]] = []
            for step_num in range(1, max_steps + 1):
                snapshot = await DOMFilter.extract_from_playwright(page, query=goal, max_elements=20)
                registry = ElementRegistry(snapshot)
                compact_ctx = registry.to_llm_payload(max_elements=20)

                decision = optimization_service.harness.explore_step(
                    goal=goal,
                    history=history,
                    compact_registry=compact_ctx,
                    model=model_name,
                )
                if not decision.get("success", True) and decision.get("error"):
                    return {"success": False, "error": decision["error"], "steps": history}

                if decision.get("done"):
                    return {
                        "success": True,
                        "summary": decision.get("final_summary") or decision.get("reasoning") or "Goal completed.",
                        "steps": history,
                    }

                action = (decision.get("action") or "click").lower()
                val = decision.get("value", "")
                eid = decision.get("element_id")

                if action == "navigate" and val:
                    u = val if str(val).startswith(("http://", "https://")) else f"https://{val}"
                    await page.goto(u, wait_until="domcontentloaded")
                    step_rec = {"type": "browser_navigate", "url": u, "label": f"Go to {u}"}
                    self.recorder.record_step(session_id, step_rec)
                    history.append({"step": step_num, **step_rec})
                    continue

                # Base Agent chose content eid only; Python owns selector generation & optimization
                candidates = registry.resolve_candidate_selectors(eid, preferred_strategy=None)
                valid = await SelectorOptimizer.validate_on_playwright(page, candidates, timeout_ms=5000)
                if not valid:
                    history.append({"step": step_num, "action": action, "eid": eid, "error": "Element not found"})
                    continue

                sel = valid["selector"]
                if action in ("fill", "type"):
                    await page.locator(sel).first.fill(str(val))
                    step_rec = {"type": "browser_fill", "selector": sel, "value": str(val), "label": f"Fill {eid}"}
                elif action == "select":
                    await page.locator(sel).first.select_option(str(val))
                    step_rec = {"type": "browser_dropdown", "selector": sel, "value": str(val), "label": f"Select {eid}"}
                else:
                    await page.locator(sel).first.click()
                    await page.wait_for_timeout(500)
                    step_rec = {"type": "browser_click", "selector": sel, "label": f"Click {eid}"}

                self.recorder.record_step(session_id, step_rec)
                history.append({"step": step_num, **step_rec})

            return {"success": True, "summary": f"Completed {len(history)} exploration steps.", "steps": history}

        try:
            outcome = run_on_session(session_id, _explore, payload, **opts)
            script = self.recorder.get_session_script(session_id, is_async=True)
            if isinstance(outcome, dict):
                outcome["session_script"] = script
            return {"success": bool(outcome.get("success", True)), "output": outcome, "session_script": script}
        except Exception as exc:
            logger.error(f"AgenticBrowser execution failed: {exc}", exc_info=True)
            return {"success": False, "error": str(exc)}
