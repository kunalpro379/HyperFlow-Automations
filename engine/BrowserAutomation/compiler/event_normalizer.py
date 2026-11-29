"""Normalizes recorded browser trajectories into clean deterministic WorkflowDSL steps."""
import re
from typing import Any, Dict, List
from urllib.parse import urlparse
from .dsl_schema import WorkflowDSL, WorkflowStep
from ..selectors.optimizer import SelectorOptimizer


class EventNormalizer:
    """Merges redundant recorded events, parameterizes inputs, and adds smart waits/assertions."""

    @staticmethod
    def normalize_steps(raw_events: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        normalized: List[Dict[str, Any]] = []
        for ev in raw_events:
            node_type = ev.get("nodeType") or ev.get("type") or "browser_click"
            selector = ev.get("selector") or ""

            # Coalesce consecutive fills on the exact same selector
            if (
                node_type in ("browser_fill", "fill")
                and normalized
                and normalized[-1].get("type") == "browser_fill"
                and normalized[-1].get("selector") == selector
            ):
                normalized[-1]["value"] = ev.get("value", "")
                continue

            # Optimize candidates if fingerprint/metadata attached
            candidates = ev.get("candidates") or []
            if not candidates and ev.get("fingerprint"):
                opt = SelectorOptimizer.optimize(ev["fingerprint"])
                selector = opt["optimized"]["selector"] or selector
                candidates = opt["candidates"]

            step = {
                "type": node_type,
                "label": ev.get("label") or node_type,
                "selector": selector,
                "fallback_selectors": [c.get("selector") for c in candidates[1:5] if c.get("selector")],
                "value": ev.get("value"),
                "url": ev.get("url"),
                "key": ev.get("key"),
                "action": ev.get("action"),
                "fingerprint": ev.get("fingerprint") or ev.get("metadata") or {},
            }
            normalized.append(step)

        return normalized

    @classmethod
    def compile_dsl(
        cls,
        workflow_id: str,
        name: str,
        raw_events: List[Dict[str, Any]],
    ) -> WorkflowDSL:
        steps_dicts = cls.normalize_steps(raw_events)
        dsl_steps: List[WorkflowStep] = []
        inputs: Dict[str, Any] = {}
        domain = ""

        for idx, st in enumerate(steps_dicts, 1):
            url = st.get("url") or ""
            if url and not domain:
                domain = urlparse(url).netloc

            val = st.get("value")
            if st.get("type") == "browser_fill" and isinstance(val, str) and val and not val.startswith("{{"):
                param_key = re.sub(r"[^a-z0-9]+", "_", (st.get("label") or f"input_{idx}").lower()).strip("_") or f"input_{idx}"
                inputs[param_key] = {"type": "string", "default": val}

            dsl_steps.append(WorkflowStep(
                id=f"step_{idx}",
                action=st["type"],
                selector=st.get("selector", ""),
                fallback_selectors=st.get("fallback_selectors", []),
                value=val,
                url=url,
                key=st.get("key") or "",
                label=st.get("label", ""),
                fingerprint=st.get("fingerprint") or {},
            ))

        return WorkflowDSL(
            id=workflow_id,
            name=name,
            website=domain,
            inputs=inputs,
            steps=dsl_steps,
        )
