"""
BrowserOptimizationService
Unified facade connecting ExtensionBridgeClient, HarnessAgentClient, SelectorOptimizer,
DOMFilter, ElementRegistry, EventNormalizer, RecoveryPipeline, and AutomationStore.
"""
import json
import re
import threading
import time
import urllib.request
import uuid
from concurrent.futures import ThreadPoolExecutor
from typing import Any, Dict, List, Optional

from .bridge.extension_client import ExtensionBridgeClient
from .bridge.harness_client import HarnessAgentClient
from .compiler.event_normalizer import EventNormalizer
from .context.dom_filter import DOMFilter
from .context.element_registry import ElementRegistry
from .healing.recovery_pipeline import RecoveryPipeline
from .registry_store.store import AutomationStore
from .selectors.optimizer import SelectorOptimizer


class BrowserOptimizationService:
    """Central service for selector optimization, NL-to-selector, healing, and compilation."""

    def __init__(self):
        self.extension = ExtensionBridgeClient()
        self.harness = HarnessAgentClient()
        self.store = AutomationStore()
        self.recovery = RecoveryPipeline(store=self.store, harness=self.harness)
        self._bg_executor = ThreadPoolExecutor(max_workers=2, thread_name_prefix="BrowserOptBg")
        self._bg_jobs: Dict[str, Dict[str, Any]] = {}
        self._bg_lock = threading.Lock()

    def optimize_selector(self, element_info: Dict[str, Any]) -> Dict[str, Any]:
        return SelectorOptimizer.optimize(element_info)

    @staticmethod
    def _build_hierarchy_from_fingerprint(fp: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Synthesizes a structural hierarchy array from FingerprintExtractor metadata."""
        if not isinstance(fp, dict):
            return []
        dom_ctx = fp.get("domContext") or {}
        existing = dom_ctx.get("structuralHierarchy") or fp.get("structuralHierarchy")
        if isinstance(existing, list) and existing:
            return existing

        from .selectors.rules import is_stable_id, is_stable_class
        ancs = list(reversed(dom_ctx.get("ancestors") or []))
        levels: List[Dict[str, Any]] = []
        for idx, anc in enumerate(ancs):
            anc_id = anc.get("id") or ""
            anc_cls = anc.get("class") or ""
            levels.append({
                "level": idx,
                "isTarget": False,
                "tag": (anc.get("tag") or "div").lower(),
                "id": anc_id,
                "idStable": is_stable_id(anc_id),
                "role": anc.get("role") or "",
                "classes": [c for c in anc_cls.split() if is_stable_class(c)],
                "nthOfType": 1,
            })

        raw_id = fp.get("id") or ""
        levels.append({
            "level": len(levels),
            "isTarget": True,
            "tag": (fp.get("tag") or fp.get("tagName") or "div").lower(),
            "id": raw_id,
            "idStable": is_stable_id(raw_id),
            "testId": fp.get("testId") or "",
            "role": fp.get("role") or "",
            "ariaLabel": fp.get("ariaLabel") or "",
            "placeholder": fp.get("placeholder") or "",
            "name": fp.get("name") or "",
            "type": fp.get("type") or "",
            "text": (fp.get("text") or "")[:60],
            "classes": [c for c in (fp.get("classes") or []) if is_stable_class(c)],
            "nthOfType": 1,
        })
        return levels

    def inspect_selector_tree(
        self,
        selector: str = "",
        eid: Optional[str] = None,
        tab_id: Optional[int] = None,
        prompt: str = "",
    ) -> Dict[str, Any]:
        """Inspects a selector (or prompt/eid) on the live Chrome tab and returns DOM hierarchy + candidates."""
        res = self.extension.inspect_selector_tree(selector=selector, eid=eid, tab_id=tab_id)
        if res.get("success") and res.get("hierarchy"):
            fp = res.get("fingerprint") or {}
            opt = SelectorOptimizer.optimize({
                **fp,
                "selector": res.get("selector") or selector,
                "candidates": res.get("candidates") or [],
                "structuralHierarchy": res.get("hierarchy") or [],
            })
            best_sel = (opt.get("optimized") or {}).get("selector") or res.get("selector") or selector
            return {
                "success": True,
                "selector": best_sel,
                "optimized": opt.get("optimized"),
                "candidates": opt.get("candidates") or [],
                "hierarchy": res.get("hierarchy") or [],
                "fingerprint": fp,
                "matchCount": res.get("matchCount", 0),
            }

        # Fallback compatible with un-reloaded Chrome Extensions: use GET_FILTERED_SNAPSHOT + EXPAND_CONTEXT
        snap_res = self.extension.get_filtered_snapshot(
            query=prompt or selector, action_filter="", max_elements=20, tab_id=tab_id
        )
        if not snap_res.get("success") or not snap_res.get("snapshot"):
            return {"success": False, "error": snap_res.get("error") or res.get("error") or "Chrome Extension did not respond."}

        registry = ElementRegistry(snap_res["snapshot"])
        chosen_eid = eid if (eid and eid in registry.entries) else None
        if not chosen_eid and selector:
            for k, entry in registry.entries.items():
                if entry.get("bestSelector") == selector or any(c.get("selector") == selector for c in (entry.get("candidates") or [])):
                    chosen_eid = k
                    break
        if not chosen_eid and prompt and registry.entries:
            try:
                dec = self.harness.resolve_selector(query=prompt, compact_registry=registry.to_llm_payload(20))
                if dec.get("element_id") in registry.entries:
                    chosen_eid = dec["element_id"]
            except Exception:
                pass
        if not chosen_eid and registry.entries:
            chosen_eid = next(iter(registry.entries.keys()))

        if not chosen_eid:
            return {"success": False, "error": "No matching visible interactive elements on active Chrome tab."}

        exp = self.extension.expand_context([chosen_eid], include=["parent", "siblings", "candidates", "fingerprint"], tab_id=tab_id)
        exp_item = (exp.get("expanded") or [{}])[0]
        fp = exp_item.get("fingerprint") or registry.get(chosen_eid) or {}
        cands = exp_item.get("candidates") or fp.get("candidates") or registry.get(chosen_eid, {}).get("candidates") or []
        hierarchy = self._build_hierarchy_from_fingerprint(fp)
        opt = SelectorOptimizer.optimize({**fp, "candidates": cands, "structuralHierarchy": hierarchy})
        best_sel = (opt.get("optimized") or {}).get("selector") or selector or fp.get("selector") or ""
        if best_sel:
            try:
                self.extension.send_command("TEST_SELECTOR", params={"selector": best_sel}, tab_id=tab_id, timeout_sec=4.0)
            except Exception:
                pass
        return {
            "success": bool(best_sel),
            "eid": chosen_eid,
            "selector": best_sel,
            "optimized": opt.get("optimized"),
            "candidates": opt.get("candidates") or cands,
            "hierarchy": hierarchy,
            "fingerprint": fp,
            "matchCount": 1 if best_sel else 0,
        }

    def trial_optimize_selector(
        self,
        selector: str = "",
        element_info: Optional[Dict[str, Any]] = None,
        hierarchy: Optional[List[Dict[str, Any]]] = None,
        tab_id: Optional[int] = None,
        frame_id: Optional[int] = None,
        prompt: str = "",
        eid: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Runs multi-round trial-and-test optimization against the live Chrome tab:
        - If selector & hierarchy are empty but prompt is provided, resolves target via E1..En first.
        - If selector/eid is provided without hierarchy, pulls live hierarchy/fingerprint via Extension.
        - Never falls back to 'body' on empty input.
        """
        clean_sel = (selector or "").strip()
        clean_prompt = (prompt or "").strip()
        info = dict(element_info or {})
        hier = list(hierarchy or info.get("structuralHierarchy") or [])

        if not clean_sel and not hier:
            if not clean_prompt and not eid:
                return {
                    "success": False,
                    "error": "Pick an element in Chrome, select an element from Scan Chrome Tab, or enter a prompt/selector first.",
                    "optimized": None,
                    "candidates": [],
                    "trials": [],
                    "hierarchy": [],
                }
            resolved = self._resolve_prompt(query=clean_prompt, tab_id=tab_id)
            if not resolved.get("success"):
                return {**resolved, "trials": resolved.get("trials") or [], "hierarchy": resolved.get("hierarchy") or []}
            return {
                "success": True,
                "eid": resolved.get("eid"),
                "optimized": {
                    "selector": resolved.get("selector"),
                    "strategy": resolved.get("strategy"),
                    "score": resolved.get("score"),
                    "count": 1 if resolved.get("validated") else 0,
                    "unique": bool(resolved.get("validated")),
                    "visible": True,
                    "approved": bool(resolved.get("validated")),
                },
                "candidates": resolved.get("candidates") or [],
                "trials": resolved.get("trials") or [],
                "hierarchy": resolved.get("hierarchy") or [],
                "fingerprint": resolved.get("entry") or {},
                "rounds_run": max((t.get("round", 1) for t in (resolved.get("trials") or [])), default=1),
                "improved_from_fragile": False,
            }

        if not hier and (clean_sel or eid):
            inspected = self.inspect_selector_tree(selector=clean_sel, eid=eid, tab_id=tab_id, prompt=clean_prompt)
            if inspected.get("success"):
                hier = inspected.get("hierarchy") or []
                fp = inspected.get("fingerprint") or {}
                info = {**fp, **info}
                if inspected.get("candidates"):
                    info["candidates"] = inspected["candidates"]

        trial_res = SelectorOptimizer.trial_and_refine_with_extension(
            extension_client=self.extension,
            element_info=info,
            raw_selector=clean_sel,
            hierarchy=hier,
            tab_id=tab_id,
            frame_id=frame_id,
        )
        best = trial_res.get("optimized") or {}
        page_url = info.get("pageUrl") or info.get("url") or ""
        if page_url and clean_sel and best.get("selector") and best.get("selector") != clean_sel:
            try:
                self.store.record_learned_locator(
                    url=page_url,
                    old_selector=clean_sel,
                    new_selector=best["selector"],
                    strategy=best.get("strategy", "trial_optimized"),
                    method="trial_and_test",
                    confidence=max(0.0, min(1.0, int(best.get("score", 50)) / 100.0)),
                )
            except Exception:
                pass
        return {**trial_res, "hierarchy": hier, "fingerprint": info}

    def get_snapshot(
        self,
        query: str = "",
        action_filter: str = "",
        max_elements: int = 25,
        tab_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        res = self.extension.get_filtered_snapshot(
            query=query,
            action_filter=action_filter,
            max_elements=max_elements,
            tab_id=tab_id,
        )
        if not res.get("success") or "snapshot" not in res:
            return res
        reg = ElementRegistry(res["snapshot"])
        return {
            "success": True,
            "snapshot": res["snapshot"],
            "llm_context": reg.to_llm_payload(max_elements=max_elements),
        }

    def _resolve_prompt(
        self,
        query: str,
        action_filter: str = "",
        tab_id: Optional[int] = None,
        model: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Natural query -> Extension E1..En snapshot -> HarnessAgent E_id selection ->
        Extension deterministic uniqueness & visibility validation.
        Returns internal resolution payload (registry entry, candidates, page url).
        """
        snap_res = self.extension.get_filtered_snapshot(
            query=query,
            action_filter=action_filter,
            max_elements=20,
            tab_id=tab_id,
        )
        if not snap_res.get("success") or not snap_res.get("snapshot"):
            return {"success": False, "error": snap_res.get("error", "Could not snapshot active browser tab.")}

        registry = ElementRegistry(snap_res["snapshot"])
        if not registry.entries:
            snap = snap_res.get("snapshot") or {}
            diag = (f"url={snap.get('url', '?')} title={snap.get('title', '?')!r} "
                    f"interactive={snap.get('totalInteractive', 0)} "
                    f"returned={snap.get('returnedCount', 0)}")
            return {"success": False,
                    "error": f"No visible interactive elements found. Snapshot: {diag}. "
                             "Focus the target tab in Chrome and retry."}

        llm_ctx = registry.to_llm_payload(max_elements=20)
        decision = self.harness.resolve_selector(query=query, compact_registry=llm_ctx, model=model)

        # Progressive context expansion if Harness requests parent/siblings/table details
        if decision.get("need_more_context") and decision.get("expand_eids"):
            expanded = self.extension.expand_context(decision["expand_eids"], tab_id=tab_id)
            llm_ctx["expanded"] = expanded.get("expanded", [])
            decision = self.harness.resolve_selector(query=query, compact_registry=llm_ctx, model=model)

        eid = decision.get("element_id")
        if not eid or eid not in registry.entries:
            # Deterministic fallback: top-ranked element from DOMFilter
            eid = next(iter(registry.entries.keys()))

        # Base Agent chooses ONLY the semantic content (eid); Python owns selector selection & trial optimization
        entry = dict(registry.get(eid) or {})
        frame_id = entry.get("frameId")
        hierarchy = entry.get("structuralHierarchy") or []
        if not hierarchy or not entry.get("candidates"):
            try:
                exp = self.extension.expand_context([eid], include=["parent", "siblings", "candidates", "fingerprint"], tab_id=tab_id, frame_id=frame_id)
                exp_item = (exp.get("expanded") or [{}])[0]
                fp = exp_item.get("fingerprint") or {}
                if fp:
                    entry = {**fp, **entry}
                if exp_item.get("candidates"):
                    entry["candidates"] = exp_item["candidates"]
                hierarchy = hierarchy or self._build_hierarchy_from_fingerprint(entry)
            except Exception:
                pass
        trial_res = SelectorOptimizer.trial_and_refine_with_extension(
            extension_client=self.extension,
            element_info=entry,
            raw_selector=entry.get("bestSelector") or "",
            hierarchy=hierarchy,
            tab_id=tab_id,
            frame_id=frame_id,
        )
        winner = trial_res.get("optimized") or {}
        chosen_selector = winner.get("selector") or entry.get("bestSelector") or ""
        candidates = [c.get("selector") for c in (trial_res.get("candidates") or []) if c.get("selector")]

        return {
            "success": bool(chosen_selector),
            "error": None if chosen_selector else "No selector candidates resolved for prompt.",
            "eid": eid,
            "selector": chosen_selector,
            "strategy": winner.get("strategy") or entry.get("strategy", "optimized"),
            "score": winner.get("score") or entry.get("score", 0),
            "validated": bool(winner.get("approved") or winner.get("unique")),
            "candidates": trial_res.get("candidates") or entry.get("candidates", []),
            "candidate_selectors": candidates,
            "trials": trial_res.get("trials") or [],
            "hierarchy": hierarchy,
            "action": decision.get("action") or action_filter or "click",
            "reasoning": decision.get("reasoning", ""),
            "content_choice": entry.get("name") or entry.get("label") or entry.get("accessibleName") or query,
            "label": entry.get("name") or entry.get("label") or entry.get("accessibleName") or query,
            "entry": entry,
            "frame_id": frame_id,
            "local_eid": entry.get("localEid"),
            "page_url": registry.url,
        }

    def query_to_selector(
        self,
        query: str,
        action_filter: str = "",
        tab_id: Optional[int] = None,
        model: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Public NL-query -> validated selector resolution (no execution)."""
        return self._resolve_prompt(query=query, action_filter=action_filter, tab_id=tab_id, model=model)

    # Map node-level / harness action names onto DOMExecutor-supported actions
    _DOM_ACTION_MAP = {
        "click": "click",
        "double_click": "click",
        "dblclick": "click",
        "fill": "fill",
        "type": "fill",
        "type_slowly": "fill",
        "input": "fill",
        "clear_fill": "clear_fill",
        "select": "select",
        "choose": "select",
        "dropdown": "select",
        "check": "check",
        "uncheck": "uncheck",
        "hover": "hover",
        "extract_text": "extract_text",
        "get_text": "extract_text",
        "read_text": "extract_text",
        "wait": "wait_visible",
        "wait_visible": "wait_visible",
        "navigate": "navigate",
        "goto": "navigate",
        "scroll": "scroll",
    }

    @classmethod
    def _map_dom_action(cls, action: str) -> str:
        key = (action or "").strip().lower()
        return cls._DOM_ACTION_MAP.get(key, "click")

    def _background_optimize(self, element_info: Dict[str, Any], page_url: str, used_selector: str, prompt: str) -> None:
        """Runs SelectorOptimizer + site-profile learning off the request path."""
        try:
            opt = SelectorOptimizer.optimize(element_info)
            top = opt.get("optimized") or {}
            top_selector = top.get("selector")
            if not top_selector:
                return
            strategy = top.get("strategy", "optimized")
            score = int(top.get("score", 0))
            confidence = max(0.0, min(1.0, score / 100.0))
            if page_url and used_selector:
                self.store.record_learned_locator(
                    url=page_url,
                    old_selector=used_selector,
                    new_selector=top_selector,
                    strategy=strategy,
                    method="prompt_automation",
                    confidence=confidence,
                )
        except Exception:
            # Background optimization must never break the executed action
            pass

    def execute_prompt_step(self, node_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        BrowserAutomation node executor.
        Supports either a single action/prompt OR an ordered `actions` sequence
        built inside the node's connected Action Space (without creating extra nodes).
        """
        actions_seq = node_data.get("actions")
        if isinstance(actions_seq, list) and len(actions_seq) > 0:
            return self.execute_action_sequence(node_data, actions_seq)

        prompt = (node_data.get("prompt") or node_data.get("query") or node_data.get("task") or "").strip()
        explicit_selector = (node_data.get("selector") or "").strip()
        requested_action = (node_data.get("action") or "auto").strip().lower()
        value = node_data.get("value")
        tab_id = node_data.get("tabId") or node_data.get("tab_id")
        use_trusted = bool(node_data.get("useTrustedCdp"))
        optimize_bg = str(node_data.get("optimizeInBackground", "true")).lower() not in ("false", "0", "no")

        selectorless_actions = {
            "navigate", "goto", "go_back", "go_forward", "reload",
            "new_tab", "close_tab", "switch_tab", "scroll", "screenshot", "wait", "wait_for_load",
        }
        if not prompt and not explicit_selector and requested_action not in selectorless_actions:
            return {"success": False, "error": "prompt (or selector) is required for browser_automation node."}

        # Auto-detect pure URL navigation intents like "go to amazon.com" or "open https://google.com"
        if requested_action == "auto" and prompt:
            nav_m = re.match(
                r"^(?:go\s+to|navigate\s+to|open|visit)\s+(https?://\S+|[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:[/\?#]\S*)?)$",
                prompt,
                re.IGNORECASE,
            )
            if nav_m or (value and re.match(r"^(https?://|[a-z0-9-]+\.[a-z]{2,})", str(value).strip(), re.I) and not explicit_selector):
                requested_action = "navigate"
                if not value and nav_m:
                    value = nav_m.group(1)

        if requested_action == "navigate" and value:
            v_str = str(value).strip()
            if v_str and not re.match(r"^(?:https?://|about:|chrome:)", v_str, re.I):
                value = f"https://{v_str}"

        if not explicit_selector and requested_action == "auto":
            return self._agentic_prompt_step(node_data, prompt)

        entry: Dict[str, Any] = {}
        page_url = ""
        eid = None
        chosen_selector = ""
        candidates: List[str] = []
        decision_action = "click"
        reasoning = ""
        label = prompt or explicit_selector or requested_action
        frame_id = None
        local_eid = None

        if requested_action in selectorless_actions:
            decision_action = requested_action
            chosen_selector = explicit_selector
            reasoning = f"Direct {requested_action} action."
        elif explicit_selector:
            raw_cands = node_data.get("candidates") or []
            cand_selectors = [explicit_selector] + [
                (c.get("selector") if isinstance(c, dict) else str(c))
                for c in raw_cands
            ]
            cand_selectors = [s for i, s in enumerate(cand_selectors) if s and s not in cand_selectors[:i]]
            validation = self.extension.validate_candidates(cand_selectors, tab_id=tab_id)
            winner = validation.get("winner") if validation.get("success") else None
            chosen_selector = (winner or {}).get("selector") or explicit_selector
            candidates = cand_selectors
            decision_action = requested_action if requested_action != "auto" else "click"
            reasoning = "Explicit selector validated with fallback candidates."
        else:
            resolved = self._resolve_prompt(
                query=prompt,
                action_filter="" if requested_action == "auto" else requested_action,
                tab_id=tab_id,
                model=node_data.get("model"),
            )
            if not resolved.get("success"):
                return resolved
            eid = resolved.get("eid")
            chosen_selector = resolved.get("selector") or ""
            candidates = resolved.get("candidate_selectors") or []
            entry = resolved.get("entry") or {}
            page_url = resolved.get("page_url") or ""
            frame_id = resolved.get("frame_id")
            local_eid = resolved.get("local_eid")
            decision_action = resolved.get("action") or "click"
            reasoning = resolved.get("reasoning") or ""
            label = resolved.get("label") or prompt

        dom_action = self._map_dom_action(requested_action if requested_action != "auto" else decision_action)

        command = {
            "action": dom_action,
            "selector": chosen_selector,
            "eid": eid,
            "candidates": candidates,
            "value": value,
            "timeout": int(node_data.get("timeout") or 8000),
            "pressKey": node_data.get("pressKey") or "",
            "frameId": frame_id,
            "localEid": local_eid,
        }
        exec_res = self.extension.execute_action(command, use_trusted_cdp=use_trusted, tab_id=tab_id)

        healed = False
        if not exec_res.get("success") and chosen_selector:
            heal_res = self._attempt_self_heal(
                goal=prompt or label,
                action=dom_action,
                value=value,
                failed_selector=exec_res.get("usedSelector") or chosen_selector,
                failed_eid=eid,
                error=exec_res.get("error") or "action failed",
                tab_id=tab_id,
                use_trusted=use_trusted,
                model=node_data.get("model"),
                page_url=page_url or node_data.get("url") or "",
            )
            if heal_res:
                exec_res = heal_res["exec_res"]
                chosen_selector = heal_res.get("selector") or chosen_selector
                eid = heal_res.get("eid") or eid
                healed = True

        optimized_in_background = False
        if optimize_bg and entry:
            threading.Thread(
                target=self._background_optimize,
                args=(dict(entry), page_url or node_data.get("url") or "", chosen_selector, prompt),
                daemon=True,
            ).start()
            optimized_in_background = True

        return {
            "success": bool(exec_res.get("success")),
            "error": exec_res.get("error"),
            "action": dom_action,
            "requested_action": requested_action,
            "selector": chosen_selector,
            "eid": eid,
            "label": label,
            "reasoning": reasoning,
            "validated": True,
            "healed": healed,
            "optimized_in_background": optimized_in_background,
            "executed": exec_res,
            "output": exec_res.get("text") or exec_res.get("output") or (
                f"{dom_action} executed on '{label}' via {chosen_selector}"
            ),
        }

    @staticmethod
    def _emit_agent_step(node_id: Optional[str], payload: Dict[str, Any]) -> None:
        """Fire-and-forget step event to Node bridge SSE -> dashboard action feed."""
        if not node_id:
            return
        def _post() -> None:
            try:
                body = json.dumps({
                    "event": "browser_agent_step",
                    "data": {"nodeId": node_id, "ts": int(time.time() * 1000), **payload},
                }).encode("utf-8")
                req = urllib.request.Request(
                    "http://127.0.0.1:3000/api/emit",
                    data=body,
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                urllib.request.urlopen(req, timeout=3)
            except Exception:
                pass
        threading.Thread(target=_post, daemon=True).start()

    def run_agentic_prompt(
        self,
        prompt: str,
        tab_id: Optional[int] = None,
        model: Optional[str] = None,
        max_steps: int = 6,
        use_trusted: bool = False,
        node_id: Optional[str] = None,
        mode: str = "live",
    ) -> Dict[str, Any]:
        """
        Bounded agent loop on the live extension tab:
        snapshot -> HarnessAgent step plan -> deterministic selector -> execute -> repeat
        until the planner reports done or max_steps is reached.

        mode="finetune": learned site-profile selectors are consulted first, unknown
        actions pass through to the extension unmodified, failed/missing selectors
        fall back to optimizer candidates, and every executed step feeds
        SelectorOptimizer + AutomationStore site-profile learning in background.
        """
        finetune = (mode or "live").strip().lower() == "finetune"
        history: List[Dict[str, Any]] = []
        extracted_text = ""
        page_url = ""
        self._emit_agent_step(node_id, {"kind": "start", "goal": prompt, "mode": mode})

        for step_num in range(1, max_steps + 1):
            snap_res: Dict[str, Any] = {}
            for _attempt in range(3):
                snap_res = self.extension.get_filtered_snapshot(
                    query=prompt, action_filter="", max_elements=20, tab_id=tab_id
                )
                if snap_res.get("success") and (snap_res.get("snapshot") or {}).get("elements"):
                    break
                time.sleep(0.9)
            if not snap_res.get("success") or not snap_res.get("snapshot"):
                return {
                    "success": False,
                    "error": snap_res.get("error", "Could not snapshot browser tab."),
                    "steps": history,
                }

            registry = ElementRegistry(snap_res["snapshot"])
            page_url = registry.url or page_url
            if not registry.entries:
                snap = snap_res.get("snapshot") or {}
                diag = (f"url={snap.get('url', '?')} title={snap.get('title', '?')!r} "
                        f"interactive={snap.get('totalInteractive', 0)} "
                        f"returned={snap.get('returnedCount', 0)}")
                return {
                    "success": False,
                    "error": f"No visible interactive elements found. Snapshot: {diag}.",
                    "steps": history,
                }

            # Live mode & Finetune mode both pass ONLY the compact E1..En reference tree to LLM
            ctx = registry.to_llm_payload(max_elements=20)
            decision = self.harness.explore_step(
                goal=prompt, history=history, compact_registry=ctx, model=model
            )
            if not decision.get("success", True) and decision.get("error"):
                return {"success": False, "error": decision["error"], "steps": history}

            if decision.get("done"):
                summary = (decision.get("final_summary")
                           or decision.get("reasoning")
                           or "Goal completed.")
                self._emit_agent_step(node_id, {"kind": "done", "summary": summary})
                return {
                    "success": True,
                    "summary": summary,
                    "steps": history,
                    "extracted_text": extracted_text,
                    "page_url": page_url,
                }

            action = (decision.get("action") or "click").strip().lower()
            value = decision.get("value") or ""
            eid = decision.get("element_id")
            entry: Dict[str, Any] = {"step": step_num, "action": action, "eid": eid}
            reg_entry: Dict[str, Any] = {}
            resolved_selector = ""

            if action == "navigate":
                target_url = str(value).strip()
                if target_url and not target_url.startswith(("http://", "https://")):
                    target_url = f"https://{target_url}"
                exec_res = self.extension.execute_action(
                    {"action": "navigate", "value": target_url},
                    use_trusted_cdp=use_trusted, tab_id=tab_id,
                )
            elif action == "scroll":
                exec_res = self.extension.execute_action(
                    {"action": "scroll"},
                    use_trusted_cdp=use_trusted, tab_id=tab_id,
                )
            else:
                reg_entry = registry.get(eid) or {}
                frame_id = reg_entry.get("frameId")
                # Selector selection is 100% Python-based (Base Agent only chose eid content)
                candidates = (
                    registry.resolve_candidate_selectors(eid, preferred_strategy=None)
                    if eid else []
                )

                if finetune:
                    learned = None
                    try:
                        learned = self.store.lookup_learned_locator(
                            registry.url or page_url or "", str(eid or ""))
                    except Exception:
                        learned = None
                    if learned and learned not in candidates:
                        candidates = [learned] + candidates
                    if not candidates and reg_entry:
                        try:
                            opt = SelectorOptimizer.optimize(dict(reg_entry))
                            top_sel = (opt.get("optimized") or {}).get("selector")
                            if top_sel:
                                candidates = [top_sel] + candidates
                        except Exception:
                            pass

                validation = (
                    self.extension.validate_candidates(
                        candidates, tab_id=tab_id, frame_id=frame_id
                    )
                    if candidates else {"success": False}
                )
                winner = validation.get("winner") if validation.get("success") else None
                selector = (winner or {}).get("selector") or (candidates[0] if candidates else "")
                if not selector and finetune:
                    try:
                        opt = SelectorOptimizer.optimize(dict(reg_entry))
                        selector = (opt.get("optimized") or {}).get("selector") or ""
                    except Exception:
                        selector = ""
                if not selector:
                    entry["error"] = "No selector resolved for planned element."
                    history.append(entry)
                    continue
                resolved_selector = selector
                if finetune and action not in self._DOM_ACTION_MAP:
                    dom_action = action
                else:
                    dom_action = self._map_dom_action(action)
                exec_res = self.extension.execute_action(
                    {
                        "action": dom_action,
                        "selector": selector,
                        "eid": eid,
                        "candidates": candidates,
                        "value": value,
                        "timeout": 8000,
                        "frameId": frame_id,
                        "localEid": reg_entry.get("localEid"),
                    },
                    use_trusted_cdp=use_trusted,
                    tab_id=tab_id,
                )
                if dom_action == "extract_text" and exec_res.get("success"):
                    txt = exec_res.get("text") or exec_res.get("output") or ""
                    if txt:
                        extracted_text = str(txt)

            if not exec_res.get("success") and reg_entry:
                failed_sel = exec_res.get("usedSelector") or resolved_selector
                heal_res = self._attempt_self_heal(
                    goal=prompt,
                    action=action,
                    value=value,
                    failed_selector=failed_sel,
                    failed_eid=eid,
                    error=exec_res.get("error") or "action failed",
                    tab_id=tab_id,
                    use_trusted=use_trusted,
                    model=model,
                    page_url=registry.url or page_url or "",
                )
                if heal_res:
                    exec_res = heal_res["exec_res"]
                    resolved_selector = heal_res.get("selector") or resolved_selector
                    eid = heal_res.get("eid") or eid
                    entry["healed"] = True
                    entry["heal_from"] = failed_sel
                    entry["selector"] = resolved_selector
                    reg_entry = heal_res.get("reg_entry") or reg_entry

            if finetune and reg_entry:
                used_sel = exec_res.get("usedSelector") or resolved_selector
                threading.Thread(
                    target=self._background_optimize,
                    args=(dict(reg_entry), registry.url or page_url or "",
                          used_sel or "", prompt),
                    daemon=True,
                ).start()
                entry["finetuned"] = True

            entry["ok"] = bool(exec_res.get("success"))
            if exec_res.get("error"):
                entry["error"] = exec_res["error"]
            if exec_res.get("usedSelector"):
                entry["selector"] = exec_res["usedSelector"]
            if exec_res.get("text"):
                entry["text"] = str(exec_res["text"])[:800]
            if decision.get("reasoning"):
                entry["reasoning"] = decision["reasoning"]
            history.append(entry)
            self._emit_agent_step(node_id, {
                "kind": "step",
                "step": step_num,
                "action": action,
                "eid": eid,
                "ok": entry["ok"],
                "error": entry.get("error"),
                "text": (entry.get("text") or "")[:200] or None,
                "reasoning": (decision.get("reasoning") or "")[:400] or None,
                "value": value or None,
                "selector": entry.get("selector"),
                "healed": entry.get("healed") or None,
                "heal_from": entry.get("heal_from"),
                "page_url": registry.url,
            })

            if action == "navigate":
                time.sleep(2.2)
            elif action not in ("extract_text", "wait_visible"):
                time.sleep(0.8)

        return {
            "success": True,
            "summary": f"Agent loop finished after {len(history)} step(s); goal may be incomplete.",
            "steps": history,
            "extracted_text": extracted_text,
            "page_url": page_url,
        }

    def _attempt_self_heal(
        self,
        *,
        goal: str,
        action: str,
        value: Any,
        failed_selector: str,
        failed_eid: Any,
        error: str,
        tab_id: Optional[int],
        use_trusted: bool,
        model: Optional[str],
        page_url: str,
    ) -> Optional[Dict[str, Any]]:
        """
        Self-healing: fresh snapshot -> Harness propose_heal picks a replacement
        element -> deterministic selector resolution -> re-execute.
        On success the old->new selector mapping is persisted to the site profile.
        """
        try:
            snap = self.extension.get_filtered_snapshot(
                query="", action_filter="", max_elements=25, tab_id=tab_id
            )
            if not snap.get("success") or not snap.get("snapshot"):
                return None
            reg = ElementRegistry(snap["snapshot"])
            if not reg.entries:
                return None

            heal = self.harness.propose_heal(
                failed_step={
                    "action": action,
                    "selector": failed_selector,
                    "eid": failed_eid,
                    "value": value,
                    "goal": goal,
                },
                error=error or "action failed",
                compact_registry=reg.to_llm_payload(max_elements=25),
                model=model,
            )
            if not heal or heal.get("success") is False:
                return None

            new_eid = (
                heal.get("element_id") or heal.get("elementId")
                or heal.get("eid") or heal.get("replacement_eid")
            )
            new_sel = heal.get("selector") or heal.get("new_selector") or ""
            cands: List[str] = []
            frame_id = None
            local_eid = None
            new_entry: Dict[str, Any] = {}

            if new_eid and new_eid in reg.entries:
                new_entry = reg.get(new_eid) or {}
                frame_id = new_entry.get("frameId")
                local_eid = new_entry.get("localEid")
                cands = reg.resolve_candidate_selectors(
                    new_eid,
                    preferred_strategy=heal.get("preferred_strategy") or heal.get("strategy"),
                )
                if new_sel and new_sel not in cands:
                    cands = [new_sel] + cands
                validation = (
                    self.extension.validate_candidates(cands, tab_id=tab_id, frame_id=frame_id)
                    if cands else {"success": False}
                )
                winner = validation.get("winner") if validation.get("success") else None
                new_sel = (winner or {}).get("selector") or (cands[0] if cands else "") or new_sel

            if not new_sel:
                return None

            heal_action = (heal.get("action") or action or "click").strip().lower()
            dom_action = (
                heal_action
                if heal_action not in self._DOM_ACTION_MAP
                else self._map_dom_action(heal_action)
            )
            exec_res = self.extension.execute_action(
                {
                    "action": dom_action,
                    "selector": new_sel,
                    "eid": new_eid,
                    "candidates": cands or [new_sel],
                    "value": value,
                    "timeout": 8000,
                    "frameId": frame_id,
                    "localEid": local_eid,
                },
                use_trusted_cdp=use_trusted,
                tab_id=tab_id,
            )
            if not exec_res.get("success"):
                return None

            try:
                self.store.record_learned_locator(
                    url=reg.url or page_url or "",
                    old_selector=failed_selector or "",
                    new_selector=new_sel,
                    strategy=heal.get("strategy") or "self_heal",
                    method="self_heal",
                    confidence=0.9,
                )
            except Exception:
                pass

            return {
                "exec_res": exec_res,
                "selector": new_sel,
                "eid": new_eid,
                "reg_entry": new_entry,
            }
        except Exception:
            return None

    def _agentic_prompt_step(self, node_data: Dict[str, Any], prompt: str) -> Dict[str, Any]:
        tab_id = node_data.get("tabId") or node_data.get("tab_id")
        use_trusted = bool(node_data.get("useTrustedCdp"))
        max_steps = int(node_data.get("maxSteps") or 6)
        try:
            res = self.run_agentic_prompt(
                prompt=prompt,
                tab_id=tab_id,
                model=node_data.get("model"),
                max_steps=max_steps,
                use_trusted=use_trusted,
                node_id=node_data.get("nodeId") or node_data.get("node_id"),
                mode=node_data.get("agentMode") or node_data.get("mode") or "live",
            )
        except Exception as exc:
            return {"success": False, "error": str(exc)}

        steps = res.get("steps") or []
        return {
            "success": bool(res.get("success")),
            "error": res.get("error"),
            "action": "agentic",
            "requested_action": "auto",
            "label": prompt,
            "reasoning": res.get("summary") or "",
            "validated": True,
            "optimized_in_background": False,
            "steps": steps,
            "page_url": res.get("page_url") or "",
            "output": res.get("extracted_text")
                      or res.get("summary")
                      or f"Agent completed {len(steps)} step(s).",
        }

    def submit_background_optimization(
        self,
        prompt: str,
        action_filter: str = "",
        tab_id: Optional[int] = None,
        model: Optional[str] = None,
        mode: str = "finetune",
    ) -> Dict[str, Any]:
        """Queue prompt -> reference-tree AI content choice + Python selector optimization in background."""
        job_id = f"bopt_{uuid.uuid4().hex[:8]}"
        with self._bg_lock:
            self._bg_jobs[job_id] = {
                "job_id": job_id,
                "status": "queued",
                "mode": mode,
                "prompt": prompt,
                "created_at": int(time.time() * 1000),
            }

        def _worker() -> None:
            with self._bg_lock:
                self._bg_jobs[job_id]["status"] = "running"
            try:
                resolved = self._resolve_prompt(
                    query=prompt,
                    action_filter=action_filter,
                    tab_id=tab_id,
                    model=model,
                )
                entry = resolved.get("entry") or {}
                page_url = resolved.get("page_url") or ""
                used_selector = resolved.get("selector") or ""
                if (mode or "").lower() == "finetune" and entry:
                    self._background_optimize(entry, page_url, used_selector, prompt)
                with self._bg_lock:
                    self._bg_jobs[job_id] = {
                        "job_id": job_id,
                        "status": "completed" if resolved.get("success") else "failed",
                        "mode": mode,
                        "prompt": prompt,
                        **resolved,
                    }
            except Exception as exc:
                with self._bg_lock:
                    self._bg_jobs[job_id] = {
                        "job_id": job_id,
                        "status": "failed",
                        "mode": mode,
                        "prompt": prompt,
                        "success": False,
                        "error": str(exc),
                    }

        self._bg_executor.submit(_worker)
        return {"success": True, "job_id": job_id, "status": "queued", "mode": mode}

    def get_background_optimization(self, job_id: str) -> Dict[str, Any]:
        with self._bg_lock:
            job = self._bg_jobs.get(job_id)
        if not job:
            return {"success": False, "error": f"Unknown optimization job '{job_id}'"}
        return {"success": job.get("status") != "failed", **job}

    def execute_action_sequence(self, parent_data: Dict[str, Any], actions_seq: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Executes queued actions sequentially inside a single BrowserAutomation node."""
        variables: Dict[str, Any] = dict(parent_data.get("inputContext") or {})
        step_results: List[Dict[str, Any]] = []
        last_output: Any = ""
        node_id = parent_data.get("id") or parent_data.get("nodeId")
        parent_mode = parent_data.get("agentMode") or parent_data.get("mode") or "finetune"

        for idx, step in enumerate(actions_seq, 1):
            if not isinstance(step, dict):
                continue
            step_payload = {
                "prompt": step.get("prompt") or "",
                "selector": step.get("selector") or "",
                "candidates": step.get("candidates") or [],
                "action": step.get("action") or "auto",
                "value": step.get("value") if step.get("value") not in (None, "") else (
                    variables.get(str(step.get("inVar") or "").strip(), "") if step.get("inVar") else ""
                ),
                "timeout": step.get("timeout") or parent_data.get("timeout") or 8000,
                "pressKey": step.get("pressKey") or "",
                "useTrustedCdp": bool(step.get("useTrustedCdp") or parent_data.get("useTrustedCdp")),
                "tabId": step.get("tabId") or parent_data.get("tabId"),
                "sessionId": step.get("sessionId") or parent_data.get("sessionId") or "main",
                "agentMode": parent_mode,
                "optimizeInBackground": "true" if str(parent_mode).lower() == "finetune" else "false",
                "nodeId": node_id,
                "model": parent_data.get("model"),
            }
            res = self.execute_prompt_step(step_payload)
            out_var = str(step.get("outVar") or f"step_{idx}_result").strip()
            step_out = res.get("output") or res.get("summary") or ""
            variables[out_var] = step_out
            if step_out:
                last_output = step_out
            step_entry = {
                "step": idx,
                "id": step.get("id"),
                "action": res.get("action") or step_payload["action"],
                "selector": res.get("selector") or step_payload["selector"],
                "eid": res.get("eid"),
                "success": bool(res.get("success")),
                "error": res.get("error"),
                "output": step_out,
                "outVar": out_var,
            }
            step_results.append(step_entry)
            if not res.get("success"):
                return {
                    "success": False,
                    "error": res.get("error") or f"Action #{idx} failed",
                    "steps": step_results,
                    "variables": variables,
                    "output": last_output or res.get("error") or f"Failed at action #{idx}",
                }
            if step_payload["action"] == "navigate":
                time.sleep(1.5)
            else:
                time.sleep(0.35)

        return {
            "success": True,
            "steps": step_results,
            "variables": variables,
            "output": last_output or f"Executed {len(step_results)} browser action(s).",
        }

    def compile_workflow(self, workflow_id: str, name: str, raw_events: List[Dict[str, Any]], save: bool = True) -> Dict[str, Any]:
        dsl = EventNormalizer.compile_dsl(workflow_id=workflow_id, name=name, raw_events=raw_events)
        dsl_dict = dsl.to_dict()
        saved = self.store.save_workflow(dsl_dict) if save else None
        return {"success": True, "workflow": dsl_dict, "saved": saved}


optimization_service = BrowserOptimizationService()
