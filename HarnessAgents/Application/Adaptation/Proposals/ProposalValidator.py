from __future__ import annotations

import re
from pathlib import Path


class ProposalValidator:
    def validate(self, tree: dict[str, str]) -> list[str]:
        errors = []
        for name, content in tree.items():
            if not name.endswith(".md"):
                errors.append(f"{name}: only Markdown harness components are editable")
            if "{{" in content or "{%" in content:
                errors.append(f"{name}: template delimiters are not allowed")
            if len(content) > 100_000:
                errors.append(f"{name}: component exceeds 100000 characters")
        return errors

    def notes(self, text: str) -> str:
        match = re.search(r"<notes>(.*?)</notes>", text, re.S)
        return match.group(1).strip() if match else text.strip()
