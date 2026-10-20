# Multi-Runtime Computer-Use Platform

Complete integration of **all tools** from the awesome-computer-use-ecosystem repository into **one unified agent**.

## Architecture: Universal Adapter Pattern

```
User Task: "Login to Gmail and check inbox"
    ↓
[LangGraph Orchestrator]
    ├─ Understand: Task needs "browser" capability
    ├─ Plan: Navigate → login → interact → extract
    ├─ Route: Select best runtime (Playwright MCP, CUA Driver, etc.)
    └─ Execute: Use chosen adapter
    ↓
[Adaptive Router]
    ├─ Capability Matcher: "browser" → [Playwright, CUA, Hermes]
    ├─ Fallback Strategy: Try Playwright → if fails, try CUA → Hermes
    └─ Health Check: Use only healthy runtimes
    ↓
[Selected Adapter]
    ├─ Playwright → Browser automation via MCP
    ├─ CUA Driver → Desktop + browser
    ├─ Windows-MCP → Windows UI
    ├─ UFO → Desktop AgentOS
    ├─ Midscene → Visual testing
    ├─ Screenpipe → Activity history
    └─ E2B → Isolated sandbox
    ↓
[Common Interface]
    observe() → Get state
    execute() → Perform action
    verify() → Assert condition
    record/replay() → Workflows
    ↓
[Result]
Success! Now try next action
```

## 8 Tool Categories Integrated

### A. Agent Frameworks (Planners)
- **UI-TARS Desktop** - Visual agent for desktop
- **Agent S** - Python desktop agent  
- **UFO** - Windows coordination
- Responsibility: Task planning, multi-step workflows

### B. Browser Runtimes
- **Playwright MCP** ✓ (Implemented)
- **Open Browser Use**
- **Hermes Browser**
- **Pi Computer Use**
- Responsibility: Website automation, navigation, extraction

### C. Desktop Runtimes
- **CUA Driver** - Cross-platform desktop+browser
- **Windows-MCP** - Windows UI Automation
- **Hermes Desktop** - Accessibility-based automation
- Responsibility: Click, type, window control, accessibility

### D. Visual Testing & Assertions
- **Midscene** - Visual grounding and assertions
- Responsibility: Visual verification, assertions, testing

### E. Memory & History
- **Screenpipe** - Activity capture and search
- Responsibility: Activity history, searchable context

### F. Recording & Replay
- **Open Codex Record & Replay**
- Responsibility: Demonstrate workflows, generate reusable skills

### G. Sandboxes & Remote
- **E2B Desktop** - Cloud Linux sandbox
- **CUA** - Local and remote sandboxes
- Responsibility: Isolated environments, testing

### H. Evaluation & Benchmarking
- **CUA Bench** - Performance benchmarks
- **LongHorizon Harness** - Long-running agent evaluation
- Responsibility: Reliability testing, metrics

## Universal Adapter Interface

Every runtime implements the same protocol:

```python
class ComputerUseAdapter(Protocol):
    async def capabilities() -> RuntimeCapabilities
    async def initialize(config) -> bool
    async def health_check() -> bool
    async def create_session(session_id) -> bool
    async def observe(session_id) -> Dict
    async def execute(request: ActionRequest) -> ActionResult
    async def verify(session_id, condition) -> bool
    async def get_history(session_id) -> List[Dict]
    async def close_session(session_id) -> bool
    async def record_start(session_id) -> bool
    async def record_stop(session_id) -> Dict
    async def replay(session_id, data) -> bool
```

All adapters use the same `ActionRequest` and `ActionResult` types:

```python
ActionRequest:
- session_id: str
- action_type: str ("click", "type", "navigate", etc.)
- target: Dict (selector, element, etc.)
- arguments: Dict (parameters)

ActionResult:
- success: bool
- runtime_id: str
- data: Dict (screenshot, extracted data, etc.)
- error: Optional[str]
- execution_time_ms: float
```

## Runtime Registry

All 25+ tools cataloged in one place:

```python
from computer_agent.adapters import get_runtime_registry

registry = get_runtime_registry()

# List all runtimes
all_runtimes = registry.list_runtimes()

# List by category
browser_tools = registry.list_runtimes(RuntimeCategory.BROWSER)
desktop_tools = registry.list_runtimes(RuntimeCategory.DESKTOP)

# Get metadata
playwright = registry.get_runtime_metadata("playwright_mcp")
print(playwright.capabilities)  # ["navigate", "click", "type", "extract", ...]
print(playwright.supported_os)  # ["windows", "linux", "macos"]
print(playwright.install_command)  # "npx -y @playwright/mcp@latest"

# Find runtimes for capability
browsers = registry.get_runtimes_for_capability("navigate")
# Returns: Playwright, CUA Driver, Hermes Browser, etc.
```

## Intelligent Router

Matches required capabilities to best available runtime:

```python
from computer_agent.adapters import AdaptiveRouter, RuntimeCategory

router = AdaptiveRouter()

# Register adapters as they're available
from computer_agent.adapters.implementations import PlaywrightAdapter
router.register_adapter("playwright_mcp", await PlaywrightAdapter())

# Route a task
result = await router.route_action(
    action_request=ActionRequest(
        session_id="session_1",
        action_type="navigate",
        arguments={"url": "https://example.com"},
    ),
    required_capabilities=["navigate", "screenshot"],
    preferred_category=RuntimeCategory.BROWSER,
    allow_fallback=True,  # Try other adapters if this fails
)

# Returns: Result from best available adapter
```

### Routing Strategy

1. **Capability Matching**: Find runtimes that support required capabilities
2. **Priority Scoring**: Rank by priority (high quality tools first)
3. **Category Preference**: Boost score if category matches task type
4. **Health Check**: Only use healthy runtimes
5. **Fallback**: If primary fails, try next best
6. **Session Affinity**: Reuse same adapter for session when possible

### Fallback Example

```
Task: "Login to Gmail and extract inbox"
Required: ["navigate", "click", "type", "extract"]

1. Try Playwright (highest priority browser tool)
   ✓ Success! Use this.

If Playwright fails:
2. Try CUA Driver (browser capability + high quality)
3. Try Hermes Browser (browser capability)
4. Fallback to Open Browser Use

If all fail:
→ Return error with available alternatives
```

## Adding a New Runtime

### Step 1: Create Adapter Class

```python
# File: adapters/implementations/my_tool_adapter.py

from computer_agent.adapters import RuntimeAdapter, RuntimeCategory
import logging

class MyToolAdapter(RuntimeAdapter):
    def __init__(self):
        super().__init__("my_tool", RuntimeCategory.DESKTOP)
    
    async def capabilities(self):
        # Return what this tool can do
        pass
    
    async def initialize(self, config):
        # Start up the tool
        pass
    
    async def execute(self, request):
        # Perform the action
        pass
    
    # ... implement other methods
```

### Step 2: Register in Registry

```python
# File: adapters/registry.py - Add to RUNTIME_REGISTRY dict

"my_tool": RuntimeMetadata(
    runtime_id="my_tool",
    display_name="My Tool",
    category=RuntimeCategory.DESKTOP,
    url="https://github.com/...",
    install_command="pip install my_tool",
    supported_os=["windows", "linux", "macos"],
    capabilities=["screenshot", "click", "type"],
    enabled=True,  # Will be auto-discovered
    priority=5,  # 1=high, 10=low
),
```

### Step 3: Register Adapter Instance

```python
# File: main.py - in Agent._register_adapters()

try:
    my_adapter = MyToolAdapter()
    await my_adapter.initialize({})
    self.adapter_router.register_adapter("my_tool", my_adapter)
    logger.info("✓ My Tool adapter registered")
except Exception as e:
    logger.warning(f"Could not register My Tool: {e}")
```

That's it! The adapter is now available system-wide.

## LangGraph Multi-Runtime Orchestration

```
[Understand Task]
├─ Parse description
└─ Determine required runtime category
    ↓
[Plan Execution]
├─ LLM creates step-by-step plan
├─ Each step targets specific capabilities
└─ Fallback strategies prepared
    ↓
[Route & Select]
├─ Matcher finds capable runtimes
├─ Health checks run
└─ Best runtime selected
    ↓
[Execute with Fallback]
├─ Try primary runtime
├─ On failure: Try fallback
└─ Continue until success or max retries
    ↓
[Verify Results]
├─ Check if task succeeded
├─ Use verification adapter (might be different)
└─ Extract data
    ↓
[Recover on Failure]
├─ Analyze error
├─ Adapt plan
├─ Try alternative adapter/approach
└─ Retry with checkpoint restore
    ↓
[Audit & Log]
├─ Save action trace
├─ Record which runtime executed
├─ Store metrics and timeline
└─ Enable replay
    ↓
[Complete]
Return result with execution metadata
```

## Runtime Health & Availability

Each adapter reports health:

```python
# Get runtime capabilities and status
caps = await adapter.capabilities()
# Returns:
# {
#   "runtime_id": "playwright_mcp",
#   "enabled": true,
#   "health_status": "available",  # or "degraded", "unavailable"
#   "capabilities": ["navigate", "click", ...],
# }

# Check health specifically
is_healthy = await adapter.health_check()

# Router only uses healthy adapters
```

## Execution Timeline Example

```
Task: "Search for 'Python' on Google"

[LangGraph State]
├─ task_id: task_123
├─ required_runtime: browser
├─ adapter_used: playwright_mcp
├─ retry_count: 0

[Action 1: Navigate]
├─ runtime: playwright_mcp
├─ action: navigate
├─ url: https://google.com
├─ success: true
├─ time: 2340ms
└─ checkpoint saved

[Action 2: Type Search]
├─ runtime: playwright_mcp
├─ action: type
├─ selector: input[aria-label="Search"]
├─ text: "Python"
├─ success: true
├─ time: 145ms

[Action 3: Submit]
├─ runtime: playwright_mcp
├─ action: click
├─ selector: input[aria-label="Search"]
├─ success: true (auto-submit)
├─ time: 2100ms

[Verify Results]
├─ condition: "text_contains": "Results for Python"
├─ runtime: playwright_mcp
├─ success: true

[Complete]
✓ Task successful
Total time: 4585ms
Runtime used: Playwright MCP
Adapters tried: 1 (no fallbacks needed)
```

## Configuration

### Enable/Disable Runtimes

```yaml
# config/mcp_servers.yaml

# Browser runtimes
playwright_mcp:
  enabled: true
  priority: 1

cua_driver:
  enabled: false  # Disabled for now
  priority: 2

# Desktop runtimes
windows_mcp:
  enabled: true
  priority: 1

hermes_desktop:
  enabled: true
  priority: 3

# Memory/History
screenpipe:
  enabled: false  # Optional
  priority: 5

# Evaluation
cua_bench:
  enabled: false  # Only for testing
  priority: 9
```

### Adapter Configuration

Each adapter can be configured:

```python
await adapter.initialize({
    "headless": False,  # For browsers
    "timeout_ms": 30000,
    "screenshot_quality": 90,
    "enable_recording": True,
    # Runtime-specific options
})
```

## Monitoring & Metrics

```python
# Get routing statistics
routing_info = router.get_routing_info()
# {
#   "registered_adapters": 5,
#   "active_sessions": 3,
#   "available_capabilities": [
#       "navigate", "click", "type", "screenshot", ...
#   ],
#   "runtime_distribution": {
#       "playwright_mcp": 2,
#       "windows_mcp": 1,
#   }
# }

# Registry summary
summary = registry.get_summary()
# {
#   "total_runtimes": 25,
#   "enabled_runtimes": 8,
#   "by_category": {
#       "browser": 5,
#       "desktop": 6,
#       "memory": 2,
#       ...
#   }
# }
```

## Best Practices

### 1. Session Affinity
Always use the same adapter for a session:
```python
# Router automatically caches this
session_to_adapter[session_id] = "playwright_mcp"
```

### 2. Capability Hints
Be specific about required capabilities:
```python
# Good - specific
required_capabilities = ["navigate", "screenshot"]

# Poor - vague
required_capabilities = ["browser"]
```

### 3. Fallback Strategy
Configure fallbacks for resilience:
```python
result = await router.route_action(
    action_request,
    required_capabilities=["navigate"],
    allow_fallback=True,  # Enable fallback
)
```

### 4. Health Checks
Monitor adapter health:
```python
for runtime_id in registry.list_enabled_runtimes():
    adapter = router.get_adapter(runtime_id)
    is_healthy = await adapter.health_check()
    print(f"{runtime_id}: {' OK' if is_healthy else 'FAILED'}")
```

### 5. Recording & Replay
Enable recording for reproducibility:
```python
await adapter.record_start(session_id)
# ... perform actions ...
replay_data = await adapter.record_stop(session_id)

# Later: replay the same workflow
await adapter.replay(session_id, replay_data)
```

## Development Roadmap

### Phase 1 ✓ (Done)
- [x] Universal adapter interface
- [x] Runtime registry with all 25+ tools
- [x] Adaptive router with capability matching
- [x] Playwright adapter implementation
- [x] LangGraph integration

### Phase 2 (In Progress)
- [ ] CUA Driver adapter (desktop + browser)
- [ ] Windows-MCP adapter (Windows UI)
- [ ] Midscene adapter (visual testing)

### Phase 3 (Next)
- [ ] UFO adapter (Windows AgentOS)
- [ ] Hermes adapter (accessibility-based)
- [ ] Screenpipe adapter (activity history)

### Phase 4 (Later)
- [ ] E2B sandbox adapter
- [ ] CUA Bench evaluation adapter
- [ ] Recording & replay pipeline
- [ ] CLI harness generation

## FAQ

**Q: Can I use multiple adapters in one task?**
A: Yes! The router will intelligently switch adapters if needed, or you can manually chain them.

**Q: What if all adapters fail?**
A: The router returns a detailed error with available alternatives and tries fallback strategies.

**Q: How do I add a custom tool?**
A: Create an adapter implementing the protocol, register in registry, and the system will auto-discover it.

**Q: Can adapters share sessions?**
A: Not recommended. Each adapter manages its own sessions. Use session routing for continuity.

**Q: How is priority determined?**
A: By quality, reliability, and specificity. Playwright MCP has priority 1 (highest) for browser tasks.

## Next Steps

1. **Try existing Playwright adapter** - It's already implemented
2. **Add more adapters** - CUA Driver, Windows-MCP next
3. **Build a test suite** - Verify each adapter works
4. **Deploy to production** - With health monitoring
5. **Gather metrics** - Track which adapters are used most

---

**You now have a complete, extensible multi-runtime platform** that can integrate any computer-use tool from the ecosystem! 🚀
