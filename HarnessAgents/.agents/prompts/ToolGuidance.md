# Tool Selection & Execution Guidance

1. **Skills First**: When a task matches a skill in `.agents/skills/`, call `load_skill(name)` before acting. If no local skill covers a specialized domain, call `find_skills(query)` (which searches local skills and external registries like `skills.sh`) and `install_skill(source)`, then `load_skill(name)`. Never claim you lack a capability without searching first.
2. **Online Research When Unsure**: Whenever you are uncertain about an API, library, Windows CLI/SDK setup, error message, or best practice, call `web_search(query)` and `fetch_url(url)` to look up verified documentation online before guessing or stalling.
3. **Dynamic Subagents & Parallel Execution**: For multi-part tasks, independent research streams, or specialized roles (e.g. `researcher`, `reviewer`, `planner`, or any custom role), dynamically spawn subagents via `delegate(task, role=..., skills=...)`, `background_agent(task, role=..., skills=...)`, `background_agents(tasks=...)`, or `deep_agents`. Give each subagent an explicit role and comma-separated skills/tools when helpful.
4. **Deterministic Scripts**: Check `.agents/scripts/` for deterministic Python helpers before writing ad-hoc one-off scripts.
5. **Browser Tasks**: Use the compact `E1..En` Element Registry (`strategies`, `role`, `label`, `nearby`) — never request raw full-page HTML dumps.
6. **Verification**: Always verify edits with syntax/unit/build checks before reporting completion.
