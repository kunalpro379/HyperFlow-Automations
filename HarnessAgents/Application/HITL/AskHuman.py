"""Agent-driven HITL prompt tool: lets the harness decide true_false, options, or input mode."""
from __future__ import annotations

import time
from typing import Any, Callable, Dict, List, Optional

HITL_SYSTEM_GUIDANCE = (
    "[HITL Guidance] When you need user confirmation, a selection among alternatives, or missing input, "
    "call the `ask_human` tool with a clear, context-specific `question` and the best `mode` "
    "(`true_false` for yes/no, `options` with a list of concise choices, or `input` for free text). "
    "Do not ask generic questions without context."
)


class HitlPromptManager:
    """Coordinates agent-initiated HITL questions (true_false, options, input)."""

    def __init__(self, emitter: Optional[Callable[[str, Dict[str, Any]], None]] = None):
        self.emitter = emitter

    def build_request(
        self,
        question: str,
        mode: str = "input",
        options: Optional[List[str]] = None,
        risk: str = "HITL_QUESTION",
        title: str = "Agent Question",
    ) -> Dict[str, Any]:
        normalized_mode = mode if mode in ("true_false", "options", "input", "permission") else "input"
        if normalized_mode == "options" and not options:
            normalized_mode = "input"
        return {
            "id": f"hitl_q_{int(time.time() * 1000)}",
            "type": "hitl_question",
            "mode": normalized_mode,
            "title": title,
            "question": question,
            "description": question,
            "options": list(options or []),
            "risk": risk,
        }


def register_ask_human_tool(registry: Any, ask_callback: Callable[[Dict[str, Any]], str]) -> None:
    """Register the ask_human tool on a ToolRegistry so the Harness can ask structured HITL questions."""
    from Application.HITL.Permission import Risk
    from Application.Tools.BaseTool import BaseTool, ToolContext, ToolOutput

    class AskHumanTool(BaseTool):
        name = "ask_human"
        description = (
            "Ask the human user a clarifying question or request a choice when needed. "
            "Set mode='true_false' for yes/no confirmations, mode='options' with a list of options "
            "for multiple-choice, or mode='input' for free-text input."
        )
        parameters = {
            "type": "object",
            "properties": {
                "question": {"type": "string", "description": "Clear, context-specific question for the user."},
                "mode": {
                    "type": "string",
                    "enum": ["true_false", "options", "input"],
                    "description": "UI control mode to show in HITL.",
                },
                "options": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "Choices when mode='options'.",
                },
            },
            "required": ["question", "mode"],
        }
        risk = Risk.READ_ONLY

        def execute(self, args: Dict[str, Any], ctx: ToolContext) -> ToolOutput:
            req = HitlPromptManager().build_request(
                question=str(args.get("question", "")),
                mode=str(args.get("mode", "input")),
                options=args.get("options") or [],
            )
            answer = ask_callback(req)
            return ToolOutput(content=f"User answered: {answer}")

    registry.register(AskHumanTool())
