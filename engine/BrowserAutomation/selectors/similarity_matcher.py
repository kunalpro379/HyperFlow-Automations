"""Weighted deterministic fingerprint similarity scoring (zero LLM)."""
import math
from typing import Dict, Any, List, Optional


def _str_sim(a: str, b: str) -> float:
    s1 = (a or "").strip().lower()
    s2 = (b or "").strip().lower()
    if not s1 or not s2:
        return 0.0
    if s1 == s2:
        return 1.0
    if s1 in s2 or s2 in s1:
        return 0.75
    t1, t2 = set(s1.split()), set(s2.split())
    if not t1 or not t2:
        return 0.0
    return len(t1 & t2) / max(len(t1), len(t2))


class SimilarityMatcher:
    """
    Scores candidate DOM elements against a saved semantic fingerprint (0..100).
    Weights: accessible_name(25) + role(20) + text(20) + tag(10) + parent(10) + attrs(10) + pos(5)
    """

    @staticmethod
    def score(saved_fp: Dict[str, Any], candidate_fp: Dict[str, Any]) -> int:
        if not saved_fp or not candidate_fp:
            return 0

        earned = 0.0
        possible = 0.0

        s_acc = saved_fp.get("accessibleName") or saved_fp.get("ariaLabel") or ""
        if s_acc:
            possible += 25.0
            earned += 25.0 * _str_sim(
                s_acc,
                candidate_fp.get("accessibleName") or candidate_fp.get("ariaLabel") or "",
            )

        s_role = (saved_fp.get("role") or "").lower()
        c_role = (candidate_fp.get("role") or "").lower()
        if s_role:
            possible += 20.0
            earned += 20.0 * (1.0 if s_role == c_role else 0.0)

        s_text = saved_fp.get("text") or saved_fp.get("label") or ""
        if s_text:
            possible += 20.0
            earned += 20.0 * _str_sim(
                s_text,
                candidate_fp.get("text") or candidate_fp.get("label") or "",
            )

        if saved_fp.get("tag"):
            possible += 10.0
            earned += 10.0 * (1.0 if saved_fp.get("tag", "").lower() == (candidate_fp.get("tag") or "").lower() else 0.0)

        s_ctx = saved_fp.get("domContext") or {}
        c_ctx = candidate_fp.get("domContext") or {}
        if s_ctx.get("nearbyHeading") or s_ctx.get("parentText"):
            possible += 10.0
            parent_sim = max(
                _str_sim(s_ctx.get("nearbyHeading", ""), c_ctx.get("nearbyHeading", "")),
                _str_sim(s_ctx.get("parentText", ""), c_ctx.get("parentText", "")),
            )
            earned += 10.0 * parent_sim

        attr_hits = attr_total = 0
        for key in ("name", "type", "placeholder", "testId"):
            if saved_fp.get(key):
                attr_total += 1
                if saved_fp.get(key) == candidate_fp.get(key):
                    attr_hits += 1
        if attr_total > 0:
            possible += 10.0
            earned += 10.0 * (attr_hits / attr_total)

        s_pos = saved_fp.get("position") or {}
        c_pos = candidate_fp.get("position") or {}
        if s_pos and c_pos:
            possible += 5.0
            dist = math.hypot(
                float(s_pos.get("left", 0)) - float(c_pos.get("left", 0)),
                float(s_pos.get("top", 0)) - float(c_pos.get("top", 0)),
            )
            earned += 5.0 * max(0.0, 1.0 - dist / 400.0)

        if possible <= 0:
            return 0
        return int(round((earned / possible) * 100.0))

    @classmethod
    def find_best_match(
        cls,
        saved_fp: Dict[str, Any],
        candidates: List[Dict[str, Any]],
        threshold: int = 80,
    ) -> Optional[Dict[str, Any]]:
        scored = []
        for cand in candidates:
            s = cls.score(saved_fp, cand)
            if s >= 50:
                scored.append({"similarity": s, "candidate": cand})
        scored.sort(key=lambda x: x["similarity"], reverse=True)
        if not scored:
            return None
        best = scored[0]
        return {
            "matched": best["similarity"] >= threshold,
            "similarity": best["similarity"],
            "candidate": best["candidate"],
            "top_matches": scored[:5],
        }
