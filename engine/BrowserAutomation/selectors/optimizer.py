"""Selector optimization and live Playwright/Extension validation."""
from typing import Any, Dict, List, Optional
from .candidate_generator import CandidateGenerator, SelectorCandidate
from .rules import score_stability_adjustment


class SelectorOptimizer:
    """Scores, ranks, and iteratively trial-validates candidate selectors against live pages."""

    @staticmethod
    def optimize(element_info: Dict[str, Any]) -> Dict[str, Any]:
        # Respect already-verified extension candidates if present, merge & re-rank with stability penalties
        pre_candidates = element_info.get("candidates") or []
        generated = CandidateGenerator.generate(element_info)

        merged: Dict[str, SelectorCandidate] = {}
        for item in pre_candidates:
            if isinstance(item, dict) and item.get("selector"):
                sel = item["selector"]
                pen, frag, _ = score_stability_adjustment(sel)
                raw_score = int(item.get("score", 50))
                sc = SelectorCandidate(
                    strategy=item.get("strategy", "custom"),
                    selector=sel,
                    score=max(1, raw_score - pen),
                    is_unique=bool(item.get("isUnique", item.get("is_unique", False))),
                    match_count=int(item.get("matchCount", item.get("match_count", 1))),
                    explanation=item.get("explanation", ""),
                    fragile=frag,
                )
                merged[sc.selector] = sc

        for g in generated:
            if g.selector not in merged or g.score > merged[g.selector].score:
                merged[g.selector] = g

        ranked = sorted(
            merged.values(),
            key=lambda c: (not c.fragile, c.is_unique, c.score),
            reverse=True,
        )
        top = ranked[0] if ranked else None
        return {
            "optimized": top.to_dict() if top else None,
            "candidates": [c.to_dict() for c in ranked],
        }

    @staticmethod
    def trial_and_refine_with_extension(
        extension_client: Any,
        element_info: Dict[str, Any],
        raw_selector: str = "",
        hierarchy: Optional[List[Dict[str, Any]]] = None,
        tab_id: Optional[int] = None,
        frame_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """
        Multi-round live Trial-and-Test selector optimizer:
        Round 1: Test non-fragile semantic candidates on the live Chrome tab.
        Round 2: If ambiguous (>1 match) or unmatched, generate landmark-disambiguated
                 & attribute-conjunction refinements from the structural hierarchy and re-test.
        Round 3: Fallback to remaining candidates (marked fragile) only if resilient rounds fail.
        """
        enriched = dict(element_info or {})
        clean_raw = (raw_selector or "").strip()
        if clean_raw and not enriched.get("selector"):
            enriched["selector"] = clean_raw
        if hierarchy:
            enriched["structuralHierarchy"] = hierarchy

        opt = SelectorOptimizer.optimize(enriched)
        all_candidates: List[Dict[str, Any]] = opt.get("candidates") or []
        if not all_candidates:
            return {
                "success": False,
                "error": "No element metadata or selector provided to optimize.",
                "optimized": None,
                "candidates": [],
                "trials": [],
                "rounds_run": 0,
                "improved_from_fragile": False,
            }

        trials: List[Dict[str, Any]] = []
        round1_cands = [c for c in all_candidates if not c.get("fragile")][:10]
        round3_cands = [c for c in all_candidates if c.get("fragile")][:5]

        def _run_batch(batch: List[Dict[str, Any]], round_num: int) -> Optional[Dict[str, Any]]:
            if not batch:
                return None
            selectors = [c["selector"] for c in batch]
            val = extension_client.validate_candidates(selectors, tab_id=tab_id, frame_id=frame_id)
            results = val.get("results") or []
            winner_info = None
            for idx, cand in enumerate(batch):
                res = results[idx] if idx < len(results) else {}
                count = int(res.get("count") or 0)
                visible = bool(res.get("visible"))
                enabled = bool(res.get("enabled", True))
                is_unique = count == 1
                approved = bool(res.get("approved") or (is_unique and visible))
                trial_entry = {
                    "round": round_num,
                    "strategy": cand.get("strategy", "custom"),
                    "selector": cand["selector"],
                    "score": cand.get("score", 50),
                    "fragile": bool(cand.get("fragile")),
                    "count": count,
                    "unique": is_unique,
                    "visible": visible,
                    "enabled": enabled,
                    "approved": approved,
                    "explanation": cand.get("explanation", ""),
                }
                trials.append(trial_entry)
                if approved and winner_info is None:
                    winner_info = trial_entry
            return winner_info

        # Trial Round 1: Non-fragile semantic & landmark selectors
        winner = _run_batch(round1_cands, 1)

        # Trial Round 2: Disambiguate multi-match selectors using deeper ancestor / parent context
        if not winner and hierarchy and len(hierarchy) >= 2:
            ambiguous = [t for t in trials if t["count"] > 1 and not t["fragile"]]
            ancestors = [a for a in hierarchy[:-1] if not a.get("isTarget")]
            refinements: List[Dict[str, Any]] = []
            seen_sel = {c["selector"] for c in round1_cands}
            for amb in ambiguous[:4]:
                base_sel = amb["selector"]
                for anc in reversed(ancestors):
                    prefix = ""
                    if anc.get("testId"):
                        prefix = f'[data-testid="{anc["testId"]}"]'
                    elif anc.get("id") and anc.get("idStable"):
                        prefix = f'#{anc["id"]}'
                    elif anc.get("role") in ("navigation", "banner", "search", "dialog", "toolbar", "main", "form"):
                        prefix = f'[role="{anc["role"]}"]'
                    elif anc.get("classes"):
                        prefix = f'{anc.get("tag", "div")}.{anc["classes"][0]}'
                    if prefix and prefix not in base_sel:
                        combo = f"{prefix} {base_sel}"
                        if combo not in seen_sel:
                            seen_sel.add(combo)
                            refinements.append({
                                "strategy": f"{amb['strategy']}+landmark",
                                "selector": combo,
                                "score": min(94, amb["score"] + 4),
                                "fragile": False,
                                "explanation": f"Refined multi-match via ancestor {prefix}",
                            })
            if refinements:
                winner = _run_batch(refinements[:8], 2)

        # Trial Round 3: Fragile fallback only if Rounds 1-2 found nothing unique
        if not winner and round3_cands:
            winner = _run_batch(round3_cands, 3)

        # Pick best from trials if none achieved strict count==1+visible
        if not winner and trials:
            visible_matches = [t for t in trials if t["count"] >= 1 and t["visible"]]
            visible_matches.sort(key=lambda t: (not t["fragile"], t["count"] == 1, t["score"]), reverse=True)
            winner = visible_matches[0] if visible_matches else None

        best_cand = winner or opt.get("optimized") or ({"selector": raw_selector, "strategy": "fallback", "score": 0} if raw_selector else None)
        if best_cand and best_cand.get("selector"):
            try:
                extension_client.send_command(
                    "TEST_SELECTOR",
                    params={"selector": best_cand["selector"], "frameId": frame_id},
                    tab_id=tab_id,
                    timeout_sec=4.0,
                )
            except Exception:
                pass
        return {
            "success": bool(best_cand and best_cand.get("selector")),
            "optimized": best_cand,
            "candidates": opt.get("candidates") or [],
            "trials": trials,
            "rounds_run": max((t["round"] for t in trials), default=1),
            "improved_from_fragile": bool(raw_selector and best_cand and score_stability_adjustment(raw_selector)[1] and not best_cand.get("fragile")),
        }

    @staticmethod
    async def validate_on_playwright(page, candidates: List[str], timeout_ms: int = 8000) -> Optional[Dict[str, Any]]:
        """Validates candidates on a live Playwright page, checking uniqueness and visibility."""
        if not candidates:
            return None
        per_timeout = min(max(timeout_ms // len(candidates), 1200), 3500)
        for sel in candidates:
            try:
                loc = page.locator(sel)
                count = await loc.count()
                if count == 1:
                    await loc.first.wait_for(state="visible", timeout=per_timeout)
                    return {"selector": sel, "count": 1, "visible": True, "unique": True}
            except Exception:
                continue

        # Second pass: accept first visible match if unique check failed
        for sel in candidates:
            try:
                loc = page.locator(sel).first
                await loc.wait_for(state="visible", timeout=per_timeout)
                return {"selector": sel, "count": await page.locator(sel).count(), "visible": True, "unique": False}
            except Exception:
                continue
        return None

    @staticmethod
    async def locate_optimal(page, selector_or_candidates: Any, timeout: int = 10000) -> str:
        if not selector_or_candidates:
            raise ValueError("Selector or candidates list is empty.")
        if isinstance(selector_or_candidates, list):
            candidates = [
                c.selector if isinstance(c, SelectorCandidate)
                else (c.get("selector", "") if isinstance(c, dict) else str(c))
                for c in selector_or_candidates
            ]
        else:
            candidates = CandidateGenerator.derive_semantic_candidates(str(selector_or_candidates))

        candidates = [c for c in candidates if c] or [str(selector_or_candidates)]
        found = await SelectorOptimizer.validate_on_playwright(page, candidates, timeout_ms=timeout)
        if found:
            return found["selector"]

        primary = candidates[0]
        await page.wait_for_selector(primary, timeout=timeout)
        return primary
