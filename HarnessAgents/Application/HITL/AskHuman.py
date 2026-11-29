"""Agent-driven HITL prompt tool: lets the harness decide true_false, options, or input mode."""
from __future__ import annotations

import time
from typing import Any, Callable, Dict, List, Optional

from Application.HITL.Permission import Risk
from Application.Tools.BaseTool import ToolOutput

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
    def ask_human(
        question: str,
        mode: str = "input",
        options: list[str] | None = None,
        title: str = "Agent Question",
    ) -> ToolOutput:
        """Ask the human user a clarifying question or request a choice when needed.

        Set mode='true_false' for yes/no confirmations, mode='options' with a list of options
        for multiple-choice, or mode='input' for free-text input.

        Args:
            question: Clear, context-specific question for the user.
            mode: UI control mode ('true_false', 'options', or 'input').
            options: Choices when mode='options'.
            title: Short heading for the prompt card.
        """
        req = HitlPromptManager().build_request(
            question=str(question or ""),
            mode=str(mode or "input"),
            options=list(options or []),
            title=str(title or "Agent Question"),
        )
        answer = ask_callback(req)
        return ToolOutput(content=f"User answered: {answer}")

    registry.register(ask_human, name="ask_human", risk=Risk.READ)
