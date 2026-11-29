"""Ephemeral Element Registry (E1..En) mapping LLM-safe IDs to validated selector candidates."""
from typing import Any, Dict, List, Optional
from ..selectors.optimizer import SelectorOptimizer


class ElementRegistry:
    """Holds E1..En element entries for a snapshot so the LLM only returns element IDs."""

    def __init__(self, snapshot: Optional[Dict[str, Any]] = None):
        self.url: str = ""
        self.title: str = ""
        self.entries: Dict[str, Dict[str, Any]] = {}
        if snapshot:
            self.load_snapshot(snapshot)

    def load_snapshot(self, snapshot: Dict[str, Any]) -> None:
        self.url = snapshot.get("url", "")
        self.title = snapshot.get("title", "")
        self.entries.clear()

        for idx, el in enumerate(snapshot.get("elements", []), 1):
            eid = el.get("eid") or f"E{idx}"
            if "bestSelector" in el and el.get("bestSelector"):
                entry = dict(el)
                entry["eid"] = eid
                if "candidates" not in entry:
                    opt = SelectorOptimizer.optimize(entry)
                    entry["candidates"] = opt["candidates"]
                    entry["optimized"] = opt["optimized"]
            else:
                opt = SelectorOptimizer.optimize(el)
                entry = dict(el)
                entry["eid"] = eid
                entry["bestSelector"] = opt["optimized"]["selector"]
                entry["strategy"] = opt["optimized"]["strategy"]
                entry["score"] = opt["optimized"]["score"]
                entry["optimized"] = opt["optimized"]
                entry["candidates"] = opt["candidates"]
            self.entries[eid] = entry

    def get(self, eid: str) -> Optional[Dict[str, Any]]:
        return self.entries.get(eid)

    def to_llm_payload(self, max_elements: int = 20) -> Dict[str, Any]:
        """Returns a compact, token-budgeted representation for HarnessAgents."""
        compact = []
        for idx, (eid, item) in enumerate(self.entries.items()):
            if idx >= max_elements:
                break
            compact.append({
                "eid": eid,
                "tag": item.get("tag", ""),
                "role": item.get("role", ""),
                "type": item.get("type", ""),
                "name": item.get("name") or item.get("accessibleName") or item.get("label") or "",
                "placeholder": item.get("placeholder", ""),
                "text": (item.get("text") or "")[:50],
                "nearby": item.get("nearby", ""),
                "enabled": item.get("enabled", True),
                "inViewport": item.get("inViewport", True),
            })
        return {
            "url": self.url,
            "title": self.title,
            "element_count": len(compact),
            "elements": compact,
        }

    def resolve_candidate_selectors(self, eid: str, preferred_strategy: Optional[str] = None) -> List[str]:
        entry = self.get(eid)
        if not entry:
            return []
        candidates = entry.get("candidates") or []
        selectors: List[str] = []
        if preferred_strategy:
            for c in candidates:
                if c.get("strategy") == preferred_strategy and c.get("selector"):
                    selectors.append(c["selector"])
        if entry.get("bestSelector") and entry["bestSelector"] not in selectors:
            selectors.append(entry["bestSelector"])
        for c in candidates:
            s = c.get("selector")
            if s and s not in selectors:
                selectors.append(s)
        return selectors
