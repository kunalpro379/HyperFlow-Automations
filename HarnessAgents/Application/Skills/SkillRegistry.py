from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class Skill:
    name: str
    description: str
    directory: Path

    @property
    def skill_md(self) -> Path:
        return self.directory / "SKILL.md"


_FM_FIELD = re.compile(r"^(name|description)\s*:\s*(.+)$", re.M)


class SkillRegistry:
    """Discovers agent skills from .agents/skills/<name>/SKILL.md."""

    def __init__(self, root: str | Path):
        self.root = Path(root)

    def list(self) -> list[Skill]:
        if not self.root.is_dir():
            return []
        skills = []
        for skill_md in sorted(self.root.glob("*/SKILL.md")):
            name, description = self._parse(skill_md)
            skills.append(Skill(name or skill_md.parent.name, description,
                                skill_md.parent))
        return skills

    def get(self, name: str) -> Skill | None:
        wanted = name.strip().lower()
        for skill in self.list():
            if skill.name.lower() == wanted or skill.directory.name.lower() == wanted:
                return skill
        return None

    def load(self, skill: Skill) -> str:
        parts = [skill.skill_md.read_text(encoding="utf-8", errors="replace").strip()]
        siblings = sorted(p.name for p in skill.directory.iterdir()
                          if p.is_file() and p.name != "SKILL.md")
        if siblings:
            parts.append("\nOther files in this skill directory "
                         "(read them with read_file when needed):\n"
                         + "\n".join(f"- {skill.directory / s}" for s in siblings))
        return "\n".join(parts)

    @staticmethod
    def _parse(path: Path) -> tuple[str, str]:
        text = path.read_text(encoding="utf-8", errors="replace")
        name = description = ""
        if text.startswith("---"):
            end = text.find("\n---", 3)
            if end != -1:
                for match in _FM_FIELD.finditer(text[3:end]):
                    if match.group(1) == "name":
                        name = match.group(2).strip().strip('"\'')
                    else:
                        description = match.group(2).strip().strip('"\'')
        if not description:
            for line in text.splitlines():
                stripped = line.strip()
                if stripped and not stripped.startswith(("#", "---", "name:", "description:")):
                    description = stripped
                    break
        return name, description
