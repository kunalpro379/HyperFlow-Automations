"""Client connecting BrowserOptimization & AgenticBrowser to the single Base HarnessAgent."""
import json
import os
import sys
import urllib.request
import urllib.error
from pathlib import Path
from typing import Any, Dict, List, Optional


class HarnessAgentClient:
    """
    Single gateway from BrowserAutomation to HarnessAgents (:5050).
    Falls back to in-process HarnessAgents functions if webserver :5050 is offline.
    """

    def __init__(self, base_url: Optional[str] = None):
        self.base_url = (base_url or os.environ.get("HARNESS_CONNECTOR_URL") or "http://127.0.0.1:5050").rstrip("/")

    def _post(self, endpoint: str, body: Dict[str, Any], timeout: float = 45.0) -> Optional[Dict[str, Any]]:
        req = urllib.request.Request(
            f"{self.base_url}{endpoint}",
            data=json.dumps(body).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except Exception:
            return None

    @staticmethod
    def _ensure_harness_on_path() -> None:
        harness_dir = Path(__file__).resolve().parents[3] / "HarnessAgents"
        if str(harness_dir) not in sys.path:
            sys.path.insert(0, str(harness_dir))

    def resolve_selector(
        self,
        query: str,
        compact_registry: Dict[str, Any],
        model: Optional[str] = None,
    ) -> Dict[str, Any]:
        payload = {"query": query, "snapshot": compact_registry, "model": model}
        res = self._post("/harness/browser/resolve-selector", payload)
        if res is not None:
            return res

        # Direct in-process fallback using HarnessAgents module
        try:
            self._ensure_harness_on_path()
            from Application.Agents.AutomationBuilder.selector_resolver import resolve_selector_with_harness
            return resolve_selector_with_harness(query=query, snapshot=compact_registry, model_name=model)
        except Exception as exc:
            return {"success": False, "error": f"HarnessAgent unavailable: {exc}"}

    def propose_heal(
        self,
        failed_step: Dict[str, Any],
        error: str,
        compact_registry: Dict[str, Any],
        fingerprint: Optional[Dict[str, Any]] = None,
        model: Optional[str] = None,
    ) -> Dict[str, Any]:
        payload = {
            "failedStep": failed_step,
            "error": error,
            "fingerprint": fingerprint or {},
            "snapshot": compact_registry,
            "model": model,
        }
        res = self._post("/harness/browser/heal", payload)
        if res is not None:
            return res

        try:
            self._ensure_harness_on_path()
            from Application.SelfHealing.browser_healer import heal_step_with_harness
            return heal_step_with_harness(
                failed_step=failed_step,
                error=error,
                fingerprint=fingerprint or {},
                snapshot=compact_registry,
                model_name=model,
            )
        except Exception as exc:
            return {"success": False, "error": f"HarnessAgent heal unavailable: {exc}"}

    def explore_step(
        self,
        goal: str,
        history: List[Dict[str, Any]],
        compact_registry: Dict[str, Any],
        model: Optional[str] = None,
    ) -> Dict[str, Any]:
        payload = {
            "goal": goal,
            "history": history,
            "snapshot": compact_registry,
            "model": model,
        }
        res = self._post("/harness/browser/explore-step", payload, timeout=60.0)
        if res is not None:
            return res

        try:
            self._ensure_harness_on_path()
            from Application.Agents.AutomationBuilder.selector_resolver import plan_exploration_step_with_harness
            return plan_exploration_step_with_harness(
                goal=goal,
                history=history,
                snapshot=compact_registry,
                model_name=model,
            )
        except Exception as exc:
            return {"success": False, "error": f"HarnessAgent explore unavailable: {exc}"}
