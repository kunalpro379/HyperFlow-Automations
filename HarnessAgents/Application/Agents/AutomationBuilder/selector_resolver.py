"""Harness-backed Natural Query -> Element ID resolver & autonomous step planner."""
from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any, Dict, List, Optional

from Application.LLM import with_retries
from Application.Skills.SkillRegistry import SkillRegistry
from Webserver.HarnessBuilder import resolve_model

_SKILLS_ROOT = Path(__file__).resolve().parents[3] / ".agents" / "skills"


def _load_skill_prompt(name: str, fallback: str) -> str:
    try:
        reg = SkillRegistry(_SKILLS_ROOT)
        skill = reg.get(name)
        if skill:
            return reg.load(skill)
    except Exception:
        pass
    return fallback


def _parse_json_reply(raw: str) -> Dict[str, Any]:
    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", (raw or "").strip(), flags=re.MULTILINE)
    m = re.search(r"\{.*\}", cleaned, flags=re.DOTALL)
    if m:
        cleaned = m.group(0)
    return json.loads(cleaned)


def resolve_selector_with_harness(
    query: str,
    snapshot: Dict[str, Any],
    model_name: Optional[str] = None,
) -> Dict[str, Any]:
    """Resolves a natural-language target query against a compact E1..En reference tree via Base Harness model."""
    system_prompt = _load_skill_prompt(
        "browser-selector-resolver",
        "Select the best matching element_id (content node) from the compact E1..En reference tree and return strict JSON.",
    ) + (
        "\n\nIMPORTANT BOUNDARY: You ONLY analyze the compact semantic reference tree (E1..En) "
        "and choose the matching element_id + action. Do NOT generate CSS/XPath selectors or pick selector strategies; "
        "selector synthesis and optimization run deterministically in Python."
    )
    user_payload = json.dumps({"query": query, "reference_tree": snapshot}, ensure_ascii=False)

    try:
        model = resolve_model(model_name)
        resp = with_retries(
            lambda: model.complete(
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_payload},
                ],
                tools=[],
            )
        )
        parsed = _parse_json_reply(resp.text)
        parsed.pop("preferred_strategy", None)
        parsed["success"] = True
        return parsed
    except Exception as exc:
        # Graceful deterministic fallback to first ranked element if model is offline
        elements = snapshot.get("elements") or []
        if elements:
            top = elements[0]
            return {
                "success": True,
                "element_id": top.get("eid", "E1"),
                "action": "click",
                "need_more_context": False,
                "confidence": 0.65,
                "reasoning": f"Deterministic reference-tree fallback (model note: {exc})",
            }
        return {"success": False, "error": str(exc)}


def plan_exploration_step_with_harness(
    goal: str,
    history: List[Dict[str, Any]],
    snapshot: Dict[str, Any],
    model_name: Optional[str] = None,
) -> Dict[str, Any]:
    """Plans the next single browser step for an agentic goal using ONLY the compact E1..En reference tree."""
    system_prompt = (
        "You are the Hyperflow Base Harness Browser Agent.\n"
        "You inspect ONLY the compact semantic reference tree (E1..En) and decide the NEXT single step "
        "toward the user's goal, or set done=true when the goal is satisfied.\n"
        "NEVER write CSS/XPath selectors or pick selector strategies — Python handles selector resolution "
        "and background optimization automatically from your chosen element_id.\n"
        "Available actions: click, fill, clear_fill, select, check, uncheck, hover, "
        "extract_text, wait_visible, navigate, scroll.\n"
        "Use extract_text when the goal asks to read or report page content, then set done=true with final_summary. "
        "Use navigate with value=<full https URL> to open pages; fill/select with value=<text to enter>.\n"
        "Respond ONLY with valid JSON:\n"
        '{"done": false, "element_id": "E1", "action": "click", '
        '"value": "", "content_choice": "", "final_summary": "", "reasoning": ""}'
    )
    user_payload = json.dumps(
        {"goal": goal, "recent_history": history[-8:], "reference_tree": snapshot},
        ensure_ascii=False,
    )
    try:
        model = resolve_model(model_name)
        resp = with_retries(
            lambda: model.complete(
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_payload},
                ],
                tools=[],
            )
        )
        parsed = _parse_json_reply(resp.text)
        parsed.pop("preferred_strategy", None)
        parsed["success"] = True
        return parsed
    except Exception as exc:
        return {"success": False, "done": True, "error": str(exc)}
