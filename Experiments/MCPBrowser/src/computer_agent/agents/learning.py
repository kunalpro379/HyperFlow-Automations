"""
Experience Learner: Learning from mistakes & error avoidance system.
Maintains persistent and runtime memory of errors, failed actions, and loops
to ensure the agent never repeats mistakes across retries and sessions.
"""

import json
import logging
import os
import time
from pathlib import Path
from typing import Any, Dict, List, Optional

logger = logging.getLogger(__name__)

DEFAULT_MEMORY_PATH = Path(__file__).resolve().parent.parent.parent.parent / "config" / "mistakes_memory.json"


class ExperienceLearner:
    """
    Learns from execution mistakes and provides constraints to avoid repeating them.
    """

    def __init__(self, storage_path: Optional[Path] = None):
        self.storage_path = storage_path or DEFAULT_MEMORY_PATH
        self.persistent_lessons: List[Dict[str, Any]] = []
        self._load_persistent_lessons()

    def _load_persistent_lessons(self) -> None:
        """Load persistent lessons from disk"""
        try:
            if self.storage_path.exists():
                with open(self.storage_path, "r", encoding="utf-8") as f:
                    self.persistent_lessons = json.load(f)
                logger.info(f"Loaded {len(self.persistent_lessons)} persistent lessons from {self.storage_path}")
            else:
                # Seed with foundational rules
                self.persistent_lessons = [
                    {
                        "trigger": "access_denied_403",
                        "rule": "If a site returns 403 Forbidden or Access Denied, do NOT retry navigating directly to it. Search Google with exact keywords or navigate to an alternative portal.",
                        "category": "browser",
                        "occurrences": 1,
                    },
                    {
                        "trigger": "element_outside_viewport",
                        "rule": "If clicking an element fails because it is outside the viewport or not visible, do NOT repeatedly click it. Perform a 'scroll' action or use search/direct URL instead.",
                        "category": "browser",
                        "occurrences": 1,
                    },
                    {
                        "trigger": "disabled_input",
                        "rule": "If chat input or textarea is disabled, do NOT attempt to type. Wait or click 'Start' / 'New' to connect first.",
                        "category": "browser",
                        "occurrences": 1,
                    },
                    {
                        "trigger": "repetition_loop",
                        "rule": "Never execute the exact same click or type action consecutively if the page state did not change.",
                        "category": "all",
                        "occurrences": 1,
                    },
                ]
                self._save_persistent_lessons()
        except Exception as e:
            logger.warning(f"Could not load persistent lessons: {e}")
            self.persistent_lessons = []

    def _save_persistent_lessons(self) -> None:
        """Save persistent lessons to disk"""
        try:
            self.storage_path.parent.mkdir(parents=True, exist_ok=True)
            with open(self.storage_path, "w", encoding="utf-8") as f:
                json.dump(self.persistent_lessons, f, indent=2)
        except Exception as e:
            logger.warning(f"Could not save persistent lessons: {e}")

    def learn_from_failure(
        self,
        task_description: str,
        category: str,
        action: str,
        target: str,
        error_msg: str,
        context: Optional[Dict[str, Any]] = None,
    ) -> str:
        """
        Synthesizes a concrete, actionable rule from a failure and saves it.
        Returns the formatted lesson.
        """
        clean_error = str(error_msg).strip()
        
        # Categorize the mistake
        if "outside of the viewport" in clean_error.lower() or "outside viewport" in clean_error.lower():
            lesson = f"Clicking '{target}' failed because it is outside the viewport. RULE: DO NOT click '{target}' again without scrolling down first (use action='scroll' or search)."
            trigger = "element_outside_viewport"
        elif "disabled" in clean_error.lower():
            lesson = f"Typing into '{target}' failed because the field is currently disabled. RULE: DO NOT attempt to type until connection is established or start button clicked."
            trigger = "disabled_input"
        elif "403" in clean_error or "access denied" in clean_error.lower() or "forbidden" in clean_error.lower():
            lesson = f"Access to '{target}' was blocked (403/Access Denied). RULE: DO NOT navigate directly to this URL again. Search for query results via Google."
            trigger = "access_denied_403"
        elif "could not click" in clean_error.lower() or "not visible" in clean_error.lower():
            lesson = f"Target element '{target}' was not visible or clickable. RULE: Avoid clicking '{target}'; try scrolling or alternative button/link text."
            trigger = f"failed_click_{target[:20]}"
        elif "loop" in clean_error.lower() or "consecutive" in clean_error.lower():
            lesson = f"Detected loop repeating action '{action}' on '{target}'. RULE: FORBIDDEN to repeat '{action}' on '{target}'. Switch to an alternative action."
            trigger = "repetition_loop"
        else:
            lesson = f"Action '{action}' on target '{target}' failed ({clean_error[:80]}). RULE: Do not repeat this exact action. Try an alternative approach."
            trigger = f"generic_{action}_{target[:15]}"

        # Check if rule already exists in persistent storage
        existing = next((l for l in self.persistent_lessons if l.get("trigger") == trigger), None)
        if existing:
            existing["occurrences"] = existing.get("occurrences", 1) + 1
            existing["last_updated"] = time.time()
        else:
            self.persistent_lessons.append({
                "trigger": trigger,
                "rule": lesson,
                "category": category,
                "action": action,
                "target": target[:60],
                "occurrences": 1,
                "created_at": time.time(),
            })
            # Keep top 50 lessons
            if len(self.persistent_lessons) > 50:
                self.persistent_lessons = self.persistent_lessons[-50:]
            self._save_persistent_lessons()

        return lesson

    def get_relevant_lessons(self, category: str = "browser", task_description: str = "") -> List[str]:
        """Retrieve relevant persistent lessons for current task/category"""
        rules = []
        for l in self.persistent_lessons:
            cat = l.get("category", "all")
            if cat in [category, "all"]:
                rule_text = l.get("rule")
                if rule_text and rule_text not in rules:
                    rules.append(rule_text)
        return rules[:6]


# Singleton instance
experience_learner = ExperienceLearner()
