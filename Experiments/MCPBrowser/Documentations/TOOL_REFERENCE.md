# Computer Use Tools Reference

## Quick Access to All 30+ Integrated Tools

This file documents all tools integrated from the awesome-computer-use-ecosystem.

---

## Tools by Category

### 🔷 BROWSER AUTOMATION (5 tools)

#### Playwright MCP ⭐ (IMPLEMENTED)
- **runtime_id**: `playwright_mcp`
- **Status**: ✅ Active
- **Install**: `npx -y @playwright/mcp@latest`
- **Integration**: MCP
- **Capabilities**: navigate, click, type, extract, screenshot, dom_snapshot
- **License**: Apache-2.0

#### Playwright CLI
- **runtime_id**: `playwright_cli`
- **Install**: `npm install -g @playwright/cli`
- **Integration**: CLI
- **Capabilities**: navigate, click, type, screenshot, test_generation, session_management
- **License**: Apache-2.0

#### Open Browser Use
- **runtime_id**: `open_browser_use`
- **Install**: Chrome extension + Python SDK
- **Integration**: SDK/MCP
- **Capabilities**: navigate, click, type, screenshot, recording
- **License**: MIT

#### Hermes Browser Automation
- **runtime_id**: `hermes_browser`
- **Install**: `pip install hermes-browser`
- **Integration**: SDK
- **Capabilities**: navigate, click, type, screenshot, CDP
- **Requires**: Auth (API key)
- **License**: MIT

#### OpenCLI
- **runtime_id**: `open_cli`
- **Install**: `npm install -g opencli`
- **Integration**: CLI
- **Capabilities**: navigate, extract, dom_snapshot, CDP, agent_skills
- **License**: Apache-2.0

---

### 💻 DESKTOP AUTOMATION (9 tools)

#### CUA Driver ⭐ (PRIMARY)
- **runtime_id**: `cua_driver`
- **Install**: `npm install -g @cua-driver/cli`
- **Integration**: MCP / CLI / SDK
- **OS Support**: macOS, Linux, Windows
- **Capabilities**: screenshot, click, type, window_control, browser
- **License**: MIT

#### Windows-MCP
- **runtime_id**: `windows_mcp`
- **Install**: `pip install windows-mcp`
- **Integration**: MCP
- **OS Support**: Windows only
- **Capabilities**: windows_ui, screenshot, click, type, system_tools
- **License**: MIT

#### Hermes Desktop (Computer Use)
- **runtime_id**: `hermes_desktop`
- **Install**: `pip install hermes-computer-use`
- **Integration**: SDK
- **OS Support**: macOS, Windows, Linux
- **Capabilities**: screenshot, click, type, keyboard, mouse, accessibility
- **License**: MIT

#### Midscene (Visual Automation)
- **runtime_id**: `midscene`
- **Install**: `npm install midscene`
- **Integration**: SDK
- **OS Support**: macOS, Windows, Linux
- **Capabilities**: visual_grounding, assertions, screenshot, automation
- **License**: MIT

#### cc-haha
- **runtime_id**: `cc_haha`
- **Install**: Git clone + `pip install .`
- **Integration**: Desktop App
- **OS Support**: macOS, Windows
- **Capabilities**: screenshot, click, type, app_control, accessibility
- **License**: MIT

#### Peekaboo
- **runtime_id**: `peekaboo`
- **Install**: `brew install openclaw/tap/peekaboo`
- **Integration**: MCP / CLI
- **OS Support**: macOS only
- **Capabilities**: screenshot, accessibility, native_actions
- **License**: MIT

#### MacosUseSDK
- **runtime_id**: `macos_use_sdk`
- **Install**: Git clone
- **Integration**: SDK (Swift)
- **OS Support**: macOS only
- **Capabilities**: accessibility, click, type, keyboard, app_discovery
- **License**: MIT

#### Tactile (Accessibility-First)
- **runtime_id**: `tactile`
- **Install**: `pip install tactile`
- **Integration**: MCP / Agent Skills
- **OS Support**: macOS, Windows
- **Capabilities**: accessibility, OCR, semantic_grounding, visual_computer_use
- **License**: PolyForm Noncommercial 1.0.0

#### Pi Computer Use
- **runtime_id**: `pi_computer_use`
- **Install**: `pip install pi-computer-use`
- **Integration**: SDK
- **OS Support**: macOS, Windows, Linux
- **Capabilities**: accessibility, screenshot, click, type, CDP, browser
- **License**: MIT

---

### 🧠 AGENT FRAMEWORKS & PLANNERS (4 tools)

#### UI-TARS Desktop
- **runtime_id**: `ui_tars_desktop`
- **Install**: Git clone
- **Integration**: Desktop App
- **OS Support**: macOS, Windows
- **Capabilities**: plan, visual_execution, application_coordination
- **License**: Apache-2.0

#### Agent S
- **runtime_id**: `agent_s`
- **Install**: `pip install agent-s`
- **Integration**: SDK / CLI
- **OS Support**: macOS, Windows, Linux
- **Capabilities**: screenshot, planning, automation
- **License**: Apache-2.0

#### UFO Desktop AgentOS
- **runtime_id**: `ufo_desktop`
- **Install**: `pip install ufo-agent`
- **Integration**: SDK
- **OS Support**: Windows only
- **Capabilities**: windows_ui, accessibility, application_coordination
- **License**: MIT

#### CLI-Anything (Harness Generation)
- **runtime_id**: `cli_anything`
- **Install**: `pip install cli-anything`
- **Integration**: SDK
- **OS Support**: macOS, Windows, Linux
- **Capabilities**: CLI_generation, agent_skills, application_harness
- **License**: Apache-2.0

---

### 💾 MEMORY & HISTORY (2 tools)

#### screenpipe
- **runtime_id**: `screenpipe`
- **Install**: `npm install screenpipe`
- **Integration**: SDK / MCP
- **OS Support**: macOS, Windows, Linux
- **Capabilities**: activity_capture, search, history, context
- **License**: Source-available (Screenpipe Commercial License)

#### Open Codex Computer History
- **runtime_id**: `open_codex_history`
- **Install**: Git clone
- **Integration**: MCP
- **OS Support**: macOS only
- **Capabilities**: event_capture, search, privacy_filtering
- **License**: MIT

---

### 🎬 RECORDING & REPLAY (1 tool)

#### Open Codex Record & Replay
- **runtime_id**: `open_codex_replay`
- **Install**: `pip install anthropic`
- **Integration**: SDK
- **OS Support**: macOS, Linux
- **Capabilities**: record, replay, skill_generation, trajectory
- **License**: MIT

---

### 🏝️ SANDBOXES & REMOTE (2 tools)

#### E2B Desktop
- **runtime_id**: `e2b_desktop`
- **Install**: `pip install e2b`
- **Integration**: SDK (Cloud)
- **OS Support**: Linux guest
- **Capabilities**: remote_desktop, sandbox, streaming, screenshot
- **Requires**: E2B account
- **License**: Apache-2.0

#### Anthropic Linux Demo
- **runtime_id**: `anthropic_linux_demo`
- **Install**: `pip install anthropic`
- **Integration**: Docker reference
- **OS Support**: Linux
- **Capabilities**: screenshot, xdotool, VNC, container
- **Requires**: Anthropic API key
- **License**: MIT

---

### 📊 EVALUATION & BENCHMARKING (2 tools)

#### CUA Bench
- **runtime_id**: `cua_bench`
- **Install**: `pip install cua-bench`
- **Integration**: SDK
- **OS Support**: macOS, Windows, Linux
- **Capabilities**: evaluation, benchmarking, training, trajectory_export
- **License**: MIT

#### LongHorizon Harness
- **runtime_id**: `long_horizon_harness`
- **Install**: Git clone
- **Integration**: Framework
- **OS Support**: macOS, Windows, Linux
- **Capabilities**: long_running_agents, recovery, evaluation
- **License**: MIT

---

### 🔬 RESEARCH & REVERSE ENGINEERING (1 tool)

#### Codex Computer Use Reverse Engineering Lab
- **runtime_id**: `codex_reverse_lab`
- **Install**: Git clone
- **Integration**: Research
- **OS Support**: macOS only
- **Capabilities**: research, protocol_analysis, accessibility_analysis
- **License**: MIT

---

## Tool Selection by Use Case

### "I need to automate a website"
1. **First choice**: Playwright MCP ✅ (implemented, no API key needed)
2. **Alternative**: Open Browser Use (full SDK/MCP)
3. **Alternative**: Hermes Browser (with API key)
4. **Alternative**: OpenCLI (for complex interactions)

### "I need to automate desktop applications"
1. **First choice**: CUA Driver (cross-platform, most capable)
2. **OS-specific**:
   - **Windows**: Windows-MCP or UFO Desktop
   - **macOS**: Peekaboo or MacosUseSDK
   - **Linux**: CUA Driver or Hermes Desktop
3. **Visual-first**: Midscene
4. **GUI testing**: Tactile

### "I need to plan complex multi-step workflows"
1. **Task decomposition**: Agent S or UFO
2. **Visual planning**: UI-TARS Desktop
3. **CLI generation**: CLI-Anything
4. **Long-running**: LongHorizon Harness

### "I need activity memory/history"
1. **Full capture**: screenpipe
2. **Event stream**: Open Codex History

### "I need to record and replay"
1. **Full pipeline**: Open Codex Record & Replay

### "I need remote/sandboxed execution"
1. **Cloud desktop**: E2B Desktop
2. **Local container**: Anthropic Linux Demo

---

## Tool Capabilities Matrix

| Tool | Screenshot | Click | Type | Navigate | Extract | Verify | Record | Replay | History | Plan | Accessible |
|------|-----------|-------|------|----------|---------|--------|--------|--------|---------|------|------------|
| Playwright MCP | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ |
| CUA Driver | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ |
| Hermes | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ |
| Midscene | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ⚠️ |
| screenpipe | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ✅ | ❌ | ❌ |
| Agent S | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ⚠️ |
| UFO | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ | ✅ |
| E2B | ✅ | ✅ | ✅ | ✅ | ⚠️ | ⚠️ | ⚠️ | ⚠️ | ❌ | ❌ | ⚠️ |

---

## How to Add a New Tool

1. **Create adapter**: `src/computer_agent/adapters/implementations/{tool_name}_adapter.py`
   ```python
   from ..base import RuntimeAdapter, RuntimeCategory, ActionRequest, ActionResult
   
   class MyToolAdapter(RuntimeAdapter):
       async def execute(self, request: ActionRequest) -> ActionResult:
           # Implementation here
           pass
   ```

2. **Add to registry**: `src/computer_agent/adapters/registry.py`
   ```python
   "my_tool": RuntimeMetadata(
       runtime_id="my_tool",
       display_name="My Tool",
       # ... metadata
   ),
   ```

3. **Register in main**: `src/computer_agent/main.py`
   ```python
   async def _register_adapters(self):
       my_adapter = MyToolAdapter()
       await my_adapter.initialize({})
       self.adapter_router.register_adapter("my_tool", my_adapter)
   ```

4. **Test**: Route action using adapter router
   ```python
   result = await self.adapter_router.route_action(
       request,
       required_capabilities=["screenshot"],
       preferred_category=RuntimeCategory.BROWSER,
   )
   ```

---

## Configuration

All tools can be configured via YAML:

**config/mcp_servers.yaml**: MCP server connection parameters
**config/app.yaml**: LLM provider and API settings
**config/policies.yaml**: Permission and access control

---

## Status Summary

| Status | Count | Tools |
|--------|-------|-------|
| ✅ Implemented | 1 | Playwright MCP |
| Cataloged | 29 | All others (ready for adapter implementation) |
| **Total** | **30** | Complete ecosystem |

---

## Performance Notes

- **Parallel execution**: Up to 4 subagents (browser, desktop, verification, recovery) running simultaneously
- **Fallback strategy**: Automatic tool switching if primary fails
- **Session caching**: Persistent browser/desktop sessions reduce setup time
- **Dependency aware**: Tasks respect dependencies, maximize parallelization

---

## Next Integration Priorities

1. **CUA Driver** - Cross-platform desktop automation
2. **Windows-MCP** - Windows-specific features
3. **Hermes** - Multi-platform automation
4. **UFO** - Windows desktop framework
5. **screenpipe** - Activity capture & history

Each can be integrated in ~100-200 lines following the adapter pattern.
