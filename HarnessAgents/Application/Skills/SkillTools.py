from __future__ import annotations

from Application.HITL.Permission import Risk
from Application.Paths import skills_dir
from Application.Tools.BaseTool import ToolContext, ToolError, ToolOutput

from .SkillRegistry import SkillRegistry


def _registry(ctx: ToolContext) -> SkillRegistry:
    return SkillRegistry(skills_dir(ctx.workspace))


def load_skill(ctx: ToolContext, name: str) -> ToolOutput:
    """Load a skill's full instructions before doing a task it covers.

    Args:
        name: Skill name as listed in the skills section, e.g. 'pr-create'.
    """
    registry = _registry(ctx)
    skill = registry.get(name)
    if skill is None:
        available = ", ".join(s.name for s in registry.list()) or "none"
        raise ToolError(f"unknown skill {name!r}; available skills: {available}")
    return ToolOutput(registry.load(skill))


def register_skill_tools(registry) -> None:
    registry.register(load_skill, risk=Risk.READ)


def skills_section(state) -> str:
    registry = SkillRegistry(skills_dir(getattr(state, "workspace", ".")))
    skills = registry.list()
    if not skills:
        return ""
    lines = ["Skills — when a task matches a description, call load_skill "
             "with its name FIRST and follow its instructions:"]
    for skill in skills:
        desc = f" — {skill.description}" if skill.description else ""
        lines.append(f"- {skill.name}{desc}")
    return "\n".join(lines)
