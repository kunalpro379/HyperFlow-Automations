from __future__ import annotations

import json
import re
import time
import uuid
from pathlib import Path
from typing import TYPE_CHECKING, Any

from Application.Agents.AgentConfig import AgentConfig
from Application.Agents.AgentResult import AgentResult
from Application.HITL.Permission import Risk
from Application.Tools.BaseTool import ToolOutput

if TYPE_CHECKING:
    from Application.Tools.Registry import ToolRegistry

_SUMMARY_CAP = 4000


def _parse_skills(skills: str | list[str] | tuple[str, ...] | None) -> list[str]:
    if not skills:
        return []
    if isinstance(skills, str):
        return [s.strip() for s in re.split(r"[,\n;]+", skills) if s.strip()]
    return [str(s).strip() for s in skills if str(s).strip()]


def _load_roster_entry(workspace: Any, role: str) -> tuple[str, str, list[str]]:
    """Resolve optional role/description/skills from .agents/subagents/roster.json."""
    clean_role = (role or "").strip() or "Specialist"
    if not workspace:
        return clean_role, "", []
    roster_path = Path(workspace) / ".agents" / "subagents" / "roster.json"
    if not roster_path.is_file():
        return clean_role, "", []
    try:
        raw = json.loads(roster_path.read_text(encoding="utf-8"))
    except Exception:
        return clean_role, "", []
    if not isinstance(raw, dict):
        return clean_role, "", []

    key_lower = clean_role.lower()
    entry = None
    for k, v in raw.items():
        if not isinstance(v, dict):
            continue
        if str(k).lower() == key_lower or str(v.get("role", "")).lower() == key_lower:
            entry = v
            break
    if entry is None:
        return clean_role, "", []
    resolved_role = str(entry.get("role") or clean_role).strip()
    desc = str(entry.get("description") or "").strip()
    rskills = _parse_skills(entry.get("skills"))
    return resolved_role, desc, rskills


def _resolve_subagent_profile(
    workspace: Any, role: str, skills: str | list[str] | tuple[str, ...] | None
) -> tuple[str, str, list[str]]:
    resolved_role, desc, roster_skills = _load_roster_entry(workspace, role)
    explicit_skills = _parse_skills(skills)
    merged: list[str] = []
    for item in [*roster_skills, *explicit_skills]:
        if item not in merged:
            merged.append(item)
    return resolved_role, desc, merged


def _frame_subagent_task(task: str, role: str, description: str, skills: list[str]) -> str:
    header_parts = [f"[Subagent Role: {role}]"]
    if description:
        header_parts.append(f"Specialty: {description}")
    if skills:
        header_parts.append(
            f"Requested tools/skills: {', '.join(skills)} "
            "(if a named skill is in .agents/skills, call load_skill(name) first; "
            "use web_search/fetch_url for online research or find_skills/install_skill if missing)."
        )
    else:
        header_parts.append(
            "You have workspace search, web_search/fetch_url for online research, "
            "and load_skill/find_skills/install_skill for capabilities."
        )
    return "\n".join(header_parts) + "\n\nTask:\n" + task


def delegate_tools(preset: str = "minimal", allow_edit: bool = False) -> "ToolRegistry":
    from Application.Memory.MemoryTools import register_memory_tools
    from Application.Skills.SkillTools import register_skill_tools
    from Application.Tools.SearchTools import register_search_tools
    from Application.Tools.Toolset import coding_tools
    from Application.Tools.WebTools import register_web_tools

    registry = coding_tools("full" if allow_edit else preset)
    if not allow_edit:
        for edit_tool in ("edit_file", "write_file", "apply_patch"):
            registry.discard(edit_tool)
    register_search_tools(registry)
    register_web_tools(registry)
    register_skill_tools(registry)
    register_memory_tools(registry)
    return registry


class DelegateAgent:
    def __init__(
        self,
        agent: Any,
        max_steps: int | None = 15,
        *,
        role: str = "Delegate",
        skills: str | list[str] | tuple[str, ...] | None = None,
        allow_edit: bool = False,
        subagent_id: str = "",
        background_engine: Any = None,
        background_depth: int = 0,
        background_max_depth: int = 3,
        background_agent_max_steps: int = 40,
        background_owner: Any = None,
    ) -> None:
        self.parent = agent
        self.max_steps = None if max_steps == 0 else max_steps
        resolved_role, role_desc, resolved_skills = _resolve_subagent_profile(
            getattr(agent, "workspace", None), role, skills
        )
        self.role = resolved_role
        self.role_description = role_desc
        self.skills = resolved_skills
        self.allow_edit = bool(allow_edit)
        self.subagent_id = subagent_id
        self._tools: Any = None
        self._bg_engine = background_engine
        self._bg_depth = background_depth
        self._bg_max_depth = background_max_depth
        self._bg_agent_max_steps = background_agent_max_steps
        self._bg_owner = background_owner

    @property
    def tools(self) -> "ToolRegistry":
        if self._tools is None:
            self._tools = delegate_tools(allow_edit=self.allow_edit)
        return self._tools

    def run(self, task: str) -> AgentResult:
        from Application.Agents.Harness import Harness

        bg_enabled = self._bg_engine is not None and self._bg_depth <= self._bg_max_depth
        config = AgentConfig(
            max_steps=self.max_steps,
            sandbox=self.parent.config.sandbox,
            preset="full" if self.allow_edit else "minimal",
            context_budget=self.parent.config.context_budget,
            allow_delegate=False,
            background_tasks=bg_enabled,
            background_depth=self._bg_depth,
            background_max_depth=self._bg_max_depth,
            background_agent_max_steps=self._bg_agent_max_steps,
            is_subagent=True,
            subagent_id=self.subagent_id,
            subagent_role=self.role,
        )
        parent_emitter = getattr(self.parent.config, "event_emitter", None)
        if parent_emitter is not None:
            sid = self.subagent_id
            role = self.role
            is_bg = self._bg_depth > 0
            started = time.time()

            def _scoped_emitter(ev_type: str, data: dict) -> None:
                if ev_type in ("task_start", "sandbox_status", "checklist_update", "final", "done"):
                    return
                enriched = dict(data) if isinstance(data, dict) else {"value": data}
                enriched["is_subagent"] = True
                if sid:
                    enriched.setdefault("subagent_id", sid)
                enriched.setdefault("subagent_role", role)
                parent_emitter(ev_type, enriched)
                if sid and ev_type == "command_exec":
                    cmd = str(enriched.get("command") or "").strip().splitlines()[0][:80]
                    elapsed_s = max(0, int(time.time() - started))
                    if cmd:
                        parent_emitter(
                            "subagent_event",
                            {
                                "id": sid,
                                "role": role,
                                "status": "in_progress",
                                "detail": cmd,
                                "background": is_bg,
                                "elapsed": f"{elapsed_s}s",
                            },
                        )

            config.event_emitter = _scoped_emitter
        child = Harness(
            model=self.parent.model,
            workspace=self.parent.workspace,
            config=config,
            tools=self.tools,
            sandbox=self.parent.sandbox,
            policy=self.parent.policy,
            log=self.parent.log,
            background_engine=self._bg_engine if bg_enabled else None,
            background_owner=self._bg_owner,
        )
        child.state.memory = self.parent.state.memory
        child.state.run_memory = self.parent.state.run_memory
        framed = _frame_subagent_task(task, self.role, self.role_description, self.skills)
        try:
            from Application.HarnessBuilder import _SUBAGENT_STREAM_TLS
            prev_active = getattr(_SUBAGENT_STREAM_TLS, "active", False)
            _SUBAGENT_STREAM_TLS.active = True
            try:
                return child.run(framed)
            finally:
                _SUBAGENT_STREAM_TLS.active = prev_active
        except Exception:
            return child.run(framed)


def register_delegate_tools(
    tool_registry: "ToolRegistry", agent: Any, max_steps: int | None = None
) -> None:
    def delegate_task(
        task: str,
        role: str = "Specialist",
        skills: str = "",
        allow_edit: bool = False,
        max_steps_limit: int = 0,
    ) -> ToolOutput:
        """Spawn a dynamic specialist subagent to handle a self-contained subtask.

        The subagent receives codebase search, web_search/fetch_url online research,
        and skill discovery/loading tools (plus optional file editing if allow_edit=True).
        You can pass a custom role name or a roster role from `.agents/subagents/roster.json`
        (such as `researcher`, `reviewer`, or `planner`) and comma-separated skills/tools.

        Args:
            task: Clear instructions describing the subtask and expected output.
            role: Specialist role name or roster key (e.g. 'researcher', 'reviewer', 'Security Auditor').
            skills: Optional comma-separated skill or tool names to emphasize/load for this subagent.
            allow_edit: Set True if the subagent needs write/edit access to workspace files.
            max_steps_limit: Step budget for the subagent (0 = unlimited/default).
        """
        task_id = f"sub_{uuid.uuid4().hex[:8]}"
        resolved_role, _, resolved_skills = _resolve_subagent_profile(
            getattr(agent, "workspace", None), role, skills
        )
        title = task.strip().splitlines()[0][:64] or resolved_role
        effective_steps = max_steps_limit if max_steps_limit > 0 else max_steps
        t0 = time.time()
        agent._emit(
            "subagent_event",
            {
                "id": task_id,
                "title": title,
                "role": resolved_role,
                "skills": resolved_skills,
                "prompt": task[:300],
                "status": "in_progress",
                "elapsed": "0s",
            },
        )
        try:
            delegate = DelegateAgent(
                agent,
                effective_steps,
                role=resolved_role,
                skills=resolved_skills,
                allow_edit=allow_edit,
                subagent_id=task_id,
            )
            result = delegate.run(task)
            elapsed = max(0, int(time.time() - t0))
            text = result.text.strip() or "(no summary)"
            if len(text) > _SUMMARY_CAP:
                text = text[:_SUMMARY_CAP] + "\n[... truncated]"
            ui_status = "done" if result.status in ("done", "completed") else "failed"
            agent._emit(
                "subagent_event",
                {
                    "id": task_id,
                    "title": title,
                    "role": resolved_role,
                    "skills": resolved_skills,
                    "prompt": task[:300],
                    "status": ui_status,
                    "result": text[:500],
                    "elapsed": f"{elapsed}s",
                },
            )
            return ToolOutput(f"[{resolved_role} {result.status} after {result.steps} steps]\n{text}")
        except Exception as error:
            elapsed = max(0, int(time.time() - t0))
            agent._emit(
                "subagent_event",
                {
                    "id": task_id,
                    "title": title,
                    "role": resolved_role,
                    "skills": resolved_skills,
                    "status": "failed",
                    "result": str(error)[:300],
                    "elapsed": f"{elapsed}s",
                },
            )
            return ToolOutput(f"Delegate failed: {error}", is_error=True)

    tool_registry.register(delegate_task, name="delegate", risk=Risk.WORKSPACE_WRITE)
