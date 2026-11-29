---
name: find-skills
description: Discover, evaluate, and dynamically install reusable agent skills from skills.sh and curated GitHub repositories into HarnessAgents/.agents/skills when a task needs specialized workflows or domain capabilities.
---

# Find & Dynamically Load Skills

Use this skill whenever the user asks "how do I do X", "find a skill for X", or when a task requires specialized domain knowledge not already present in the currently loaded skills.

## Local Storage Location
All installed skills are stored in `HarnessAgents/.agents/skills/<skill-name>/SKILL.md` and dynamically loaded via `load_skill`.

## Workflow
1. **Check local installed skills first**:
   Call `find_skills(query="<domain or task>", include_remote=False)` to see if a matching skill is already installed in `.agents/skills/`.
   If found, call `load_skill(name="<skill-name>")` immediately and follow its instructions.
2. **Search the open ecosystem (`skills.sh` + curated registries)**:
   Call `find_skills(query="<domain or task>", include_remote=True)` (or run `npx skills find <query>`).
   Prefer reputable, audited sources:
   - `vercel-labs/skills` & `vercel-labs/agent-skills` (React, Next.js, UI, agent-browser)
   - `anthropics/skills` (document workflows, skill-creator, frontend design)
   - `openai/skills` & `microsoft/skills`
   - `github/awesome-copilot`
   - `obra/superpowers` (systematic-debugging, brainstorming, planning)
   - `wshobson/agents`, `open-agent-craft/awesome-agent-skills`, `sickn33/agentic-awesome-skills`
3. **Install into `.agents/skills/`**:
   Call `install_skill(source="<owner/repo@skill or GitHub URL>", skill_name="<name>")` (or `npx skills add <package> -y`).
4. **Load & Apply**:
   Immediately call `load_skill(name="<name>")` after installation so its instructions govern the rest of the task.
