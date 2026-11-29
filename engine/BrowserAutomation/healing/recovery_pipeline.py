"""
Layered Browser Self-Healing Pipeline:
1. Learned Site Profile lookup (0 LLM)
2. Deterministic candidate fallback (0 LLM)
3. Weighted Fingerprint Similarity Matching >= 80 (0 LLM)
4. Base HarnessAgent repair proposal + deterministic validation (minimal E1..En context)
"""
import logging
from typing import Any, Dict, List

from ..context.dom_filter import DOMFilter
from ..context.element_registry import ElementRegistry
from ..selectors.candidate_generator import CandidateGenerator
from ..selectors.optimizer import SelectorOptimizer
from ..selectors.similarity_matcher import SimilarityMatcher
from ..registry_store.store import AutomationStore
from ..bridge.harness_client import HarnessAgentClient

logger = logging.getLogger("BrowserAutomation.RecoveryPipeline")


class RecoveryPipeline:
    """Deterministic-first recovery with HarnessAgent fallback and verification."""

    def __init__(self, store: AutomationStore | None = None, harness: HarnessAgentClient | None = None):
        self.store = store or AutomationStore()
        self.harness = harness or HarnessAgentClient()

    async def _execute_on_page(self, page, action_type: str, selector: str, value: Any = "") -> Dict[str, Any]:
        if action_type in ("browser_fill", "browser_type_slowly", "browser_clear_fill", "fill"):
            await page.locator(selector).first.click(timeout=4000)
            await page.locator(selector).first.fill(str(value or ""))
            return {"success": True, "output": f"Healed fill on '{selector}'", "recovered_selector": selector}
        if action_type in ("browser_dropdown", "select"):
            await page.locator(selector).first.select_option(str(value or ""))
            return {"success": True, "output": f"Healed select on '{selector}'", "recovered_selector": selector}
        if action_type in ("browser_check", "check"):
            await page.locator(selector).first.check(timeout=4000)
            return {"success": True, "output": f"Healed check on '{selector}'", "recovered_selector": selector}

        # Default click with JS eval fallback
        try:
            await page.locator(selector).first.click(timeout=4500)
        except Exception:
            await page.eval_on_selector(selector, "el => el.click()")
        await page.wait_for_timeout(400)
        return {"success": True, "output": f"Healed click on '{selector}'", "recovered_selector": selector}

    async def recover(self, page, node_data: Dict[str, Any], failed_error: str) -> Dict[str, Any]:
        node_type = node_data.get("type", "browser_click")
        target_selector = node_data.get("selector", "")
        target_value = node_data.get("value", "")
        fingerprint = node_data.get("fingerprint") or {}
        url = page.url

        # ── Layer 1: Site Profile learned locator (0 LLM) ─────────────────────────
        if target_selector:
            learned = self.store.lookup_learned_locator(url, target_selector)
            if learned:
                valid = await SelectorOptimizer.validate_on_playwright(page, [learned], timeout_ms=3000)
                if valid:
                    res = await self._execute_on_page(page, node_type, valid["selector"], target_value)
                    res["healing_layer"] = "site_profile"
                    return res

        # ── Layer 2: Deterministic candidate fallback (0 LLM) ─────────────────────
        fallback_list: List[str] = list(node_data.get("fallback_selectors") or [])
        if target_selector:
            for s in CandidateGenerator.derive_semantic_candidates(target_selector):
                if s not in fallback_list:
                    fallback_list.append(s)

        if fallback_list:
            valid = await SelectorOptimizer.validate_on_playwright(page, fallback_list, timeout_ms=5000)
            if valid:
                res = await self._execute_on_page(page, node_type, valid["selector"], target_value)
                self.store.record_learned_locator(url, target_selector, valid["selector"], "semantic_fallback", "deterministic", 0.90)
                res["healing_layer"] = "deterministic_fallback"
                return res

        # ── Layer 3: Weighted Fingerprint Similarity Matching (0 LLM) ─────────────
        snapshot = await DOMFilter.extract_from_playwright(
            page,
            query=node_data.get("label") or fingerprint.get("accessibleName") or "",
            action_filter="fill" if "fill" in node_type else "click",
            max_elements=30,
        )
        registry = ElementRegistry(snapshot)

        if fingerprint:
            sim = SimilarityMatcher.find_best_match(fingerprint, list(registry.entries.values()), threshold=80)
            if sim and sim.get("matched"):
                cand_entry = sim["candidate"]
                cand_selectors = registry.resolve_candidate_selectors(cand_entry["eid"])
                valid = await SelectorOptimizer.validate_on_playwright(page, cand_selectors, timeout_ms=4000)
                if valid:
                    res = await self._execute_on_page(page, node_type, valid["selector"], target_value)
                    conf = round(sim["similarity"] / 100.0, 2)
                    self.store.record_learned_locator(url, target_selector, valid["selector"], cand_entry.get("strategy", "similarity"), "similarity_matcher", conf)
                    res["healing_layer"] = "similarity_matcher"
                    res["similarity"] = sim["similarity"]
                    return res

        # ── Layer 4: Single Base HarnessAgent Repair Proposal ─────────────────────
        compact_ctx = registry.to_llm_payload(max_elements=20)
        proposal = self.harness.propose_heal(
            failed_step={"type": node_type, "label": node_data.get("label", ""), "selector": target_selector, "value": target_value},
            error=failed_error,
            compact_registry=compact_ctx,
            fingerprint=fingerprint,
            model=node_data.get("model"),
        )

        if not proposal or not proposal.get("success", True) and "element_id" not in proposal:
            return {"success": False, "error": proposal.get("error", "HarnessAgent could not propose a repair.")}

        eid = proposal.get("element_id")
        preferred = proposal.get("preferred_strategy")
        proposed_selectors = registry.resolve_candidate_selectors(eid, preferred_strategy=preferred) if eid else []
        if not proposed_selectors and proposal.get("selector"):
            proposed_selectors = [proposal["selector"]]

        valid = await SelectorOptimizer.validate_on_playwright(page, proposed_selectors, timeout_ms=5000)
        if not valid:
            return {"success": False, "error": f"HarnessAgent proposed '{eid}' ({proposed_selectors}), but deterministic validation failed."}

        chosen_action = proposal.get("action") or node_type
        res = await self._execute_on_page(page, chosen_action, valid["selector"], proposal.get("value", target_value))
        self.store.record_learned_locator(
            url,
            target_selector or node_data.get("label", "unknown"),
            valid["selector"],
            preferred or "harness_heal",
            "harness_agent",
            float(proposal.get("confidence", 0.85)),
        )
        res["healing_layer"] = "harness_agent"
        res["reasoning"] = proposal.get("reasoning", "")
        return res
