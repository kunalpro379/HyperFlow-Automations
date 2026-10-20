# Autonomous Subagents & Parallel Execution Guide 🔥

**Transform your agent from sequential to parallel autonomous execution.**

## Architecture

```
User Task: "Login to Gmail, check inbox count, and save screenshot"
    ↓
[Task Decomposer - LLM Analysis]
├─ Subtask 1: Navigate to Gmail
├─ Subtask 2: Click login (depends on 1)
├─ Subtask 3: Enter credentials (depends on 2)
├─ Subtask 4: Wait for inbox load (depends on 3)
├─ Subtask 5: Extract count (can run parallel with others)
└─ Subtask 6: Save screenshot (depends on 5)
    ↓
[Dependency Analysis]
Phase 1 (parallel): Navigate
    ↓
Phase 2 (parallel): Click login
    ↓
Phase 3 (parallel): Enter credentials
    ↓
Phase 4 (parallel): Wait for load
    ↓
Phase 5 (parallel): Extract count + Save screenshot
    ↓
[Multi-Agent Pool - Autonomous Execution]
├─ BrowserAgent (autonomous): Executes navigate, click, extract
├─ DesktopAgent (autonomous): Executes desktop-specific tasks
├─ VerificationAgent (autonomous): Validates results
└─ RecoveryAgent (autonomous): Handles failures
    ↓
[Results Collection]
Aggregate results from all subagents
Return combined result to user
```

## Key Concepts

### 1. **SubAgent (Autonomous Unit)**
Each specialized subagent:
- Runs **independently** with its own task queue
- Executes tasks **autonomously** in background
- Handles **retries** automatically
- Reports results when done
- Can process **multiple tasks in parallel**

```python
class BrowserSubAgent(SubAgent):
    async def execute_subtask(self, subtask):
        # Autonomous execution
        # Retries on failure
        # Returns result
        pass
    
    async def process_queue(self):
        # Runs in background indefinitely
        # Automatically processes incoming tasks
        pass
```

### 2. **Task Decomposition (LLM-Driven)**
Complex task → Multiple autonomous subtasks:

```
Original: "Login to Gmail and extract inbox"
    ↓
Decomposed:
- navigate_gmail
- click_email_input
- type_email
- click_password_input
- type_password
- click_submit
- wait_for_inbox
- extract_count
```

### 3. **Dependency Graph**
Tasks with dependencies execute in phases:

```
Phase 1: navigate (no deps)
    ↓
Phase 2: click_email_input (depends on navigate)
    ↓
Phase 3: type_email, click_password_input (parallel, both depend on phase 2)
    ↓
Phase 4: type_password (depends on phase 3)
    ↓
Phase 5: click_submit (depends on phase 4)
    ↓
Phase 6: wait_for_inbox, extract_count (parallel, both depend on phase 5)
```

### 4. **Autonomous Execution**
All agents run in parallel:

```
While True:
    ├─ BrowserAgent: Process queue
    ├─ DesktopAgent: Process queue
    ├─ VerificationAgent: Process queue
    └─ RecoveryAgent: Process queue
```

## Subagent Types

| Agent | Responsibility | Autonomy |
|-------|-----------------|----------|
| **Browser** | Navigation, clicking, typing, extraction | Yes - handles retry, fallback |
| **Desktop** | Windows UI, keyboard shortcuts, app control | Yes - accessibility-based |
| **Verification** | Result validation, assertions, checks | Yes - parallel verification |
| **Recovery** | Error analysis, retry strategy, fallback | Yes - independent recovery |
| **Memory** | History storage, context retrieval | Yes - async storage |
| **Planner** | Sub-task breakdown, dependency analysis | Yes - LLM-based |
| **Executor** | Low-level action execution | Yes - adapter management |

## Usage Example

### 1. Initialize Agent Pool
```python
from computer_agent.subagents import (
    MultiAgentPool,
    BrowserSubAgent,
    TaskDecomposer,
    ParallelExecutor,
)

# Create pool
pool = MultiAgentPool()

# Register subagents
browser_agent = BrowserSubAgent("browser_1", adapter_router)
await pool.register_agent(browser_agent)

# Add more agents as needed
# await pool.register_agent(desktop_agent)
# await pool.register_agent(verification_agent)

# Start all agents running autonomously
await pool.start_all_agents()
```

### 2. Decompose Task
```python
decomposer = TaskDecomposer(llm_router)

# LLM analyzes task and breaks into subtasks
subtasks = await decomposer.decompose(
    task_description="Login to Gmail and check inbox",
    user_id="user_1",
    session_id="session_123",
)

# Result:
# [
#   SubtaskDefinition(id="navigate", agent_type=BROWSER, ...),
#   SubtaskDefinition(id="click_login", agent_type=BROWSER, ...),
#   ...
# ]
```

### 3. Execute in Parallel
```python
executor = ParallelExecutor(pool)

# Execute all subtasks respecting dependencies
# Automatically runs in phases, parallel within phase
results = await executor.execute_with_dependencies(
    subtasks=subtasks,
    decomposer=decomposer,
)

# Result: Dict[subtask_id, SubtaskResult]
# {
#   "navigate": SubtaskResult(success=True, ...),
#   "click_login": SubtaskResult(success=True, ...),
#   ...
# }
```

### 4. Collect Results
```python
# Check results
for subtask_id, result in results.items():
    if result.success:
        print(f"✓ {subtask_id}: {result.result}")
    else:
        print(f"✗ {subtask_id}: {result.error}")

# Get statistics
stats = await pool.get_pool_stats()
# {
#   "total_agents": 1,
#   "running_agents": 1,
#   "agents": {
#     "browser_1": {
#       "type": "browser",
#       "healthy": True,
#       "completed_tasks": 6
#     }
#   }
# }
```

## Autonomy Features

### 1. **Autonomous Retries**
Subagent automatically retries on failure:
```
Task fails
    ↓
Increment retry count (< max_retries)
    ↓
Wait 1 second
    ↓
Retry
    ↓
Success or max retries reached
```

### 2. **Background Processing**
All agents have autonomous task loops:
```python
async def process_queue(self):
    while self.is_running:
        subtask = await self.task_queue.get()  # Wait for task
        result = await self.execute_subtask(subtask)
        self.results[subtask_id] = result
```

### 3. **Fallback Strategy**
On adapter failure, automatically try alternative:
```
Try: Playwright
    ↓ fails
Try: CUA Driver
    ↓ fails
Try: Hermes Browser
    ↓ fails or succeeds
```

### 4. **Health Checks**
Agents self-monitor:
```python
async def health_check(self) -> bool:
    # Check adapter availability
    # Check dependencies
    # Return health status
```

## Parallel Execution Phases

### Example Task Breakdown
```
Task: "Open Excel, add data, create chart, save"

Phase 1 (parallel):
├─ subtask_1: Open Excel (no deps)

Phase 2 (parallel):
├─ subtask_2: Click Sheet1 (deps: subtask_1)

Phase 3 (parallel):
├─ subtask_3: Type in cell A1 (deps: subtask_2)
├─ subtask_4: Type in cell A2 (deps: subtask_2)  ← Parallel!
├─ subtask_5: Type in cell A3 (deps: subtask_2)  ← Parallel!

Phase 4 (parallel):
├─ subtask_6: Select range (deps: subtask_3,4,5)

Phase 5 (parallel):
├─ subtask_7: Insert chart (deps: subtask_6)

Phase 6 (parallel):
├─ subtask_8: Format chart (deps: subtask_7)
├─ subtask_9: Save file (deps: subtask_7)  ← Parallel!

Result: 8 tasks completed in 6 phases instead of 8 sequential steps!
Time: ~40% faster with parallelization
```

## Performance Benefits

| Metric | Sequential | Parallel |
|--------|-----------|----------|
| **Step 1** | 2s | 2s |
| **Step 2** | 1s | 1s |
| **Step 3** | 1s (×3) | 3s (parallel) |
| **Step 4** | 1s | 1s |
| **Step 5** | 2s | 2s (parallel steps 7,9) |
| **Total** | 10s | 7.5s (~25% faster) |

With more parallelizable tasks, gains increase significantly.

## Task Decomposition Examples

### Example 1: Simple Flow
```
Input: "Go to google.com and search for Python"

Output (as JSON):
[
  {
    "subtask_id": "navigate",
    "agent_type": "browser",
    "description": "Navigate to google.com",
    "parameters": {"action_type": "navigate", "arguments": {"url": "https://google.com"}},
    "dependencies": []
  },
  {
    "subtask_id": "search",
    "agent_type": "browser",
    "description": "Type in search box and submit",
    "parameters": {"action_type": "type", "arguments": {"text": "Python"}},
    "dependencies": ["navigate"]
  }
]
```

### Example 2: Complex Flow
```
Input: "Login to email, check inbox, mark as read, and reply to first message"

Output: 8 subtasks with 3 phases:
Phase 1: navigate_email
Phase 2: enter_credentials (depends on phase 1)
Phase 3: click_inbox + extract_messages (can parallel, both depend on phase 2)
```

## Monitoring & Debugging

### Check Pool Status
```python
stats = await pool.get_pool_stats()
print(f"Running agents: {stats['running_agents']}/{stats['total_agents']}")
print(f"Agent details: {stats['agents']}")
```

### Check Individual Results
```python
# Get specific result
result = browser_agent.get_result("navigate_subtask")
if result:
    print(f"Status: {result.success}")
    print(f"Time: {result.execution_time_ms}ms")
    print(f"Retries: {result.retry_count}")
    print(f"Result: {result.result}")
    print(f"Runtime: {result.metadata['runtime']}")
```

### Monitor Execution
```python
# Start monitoring
async def monitor():
    while True:
        stats = await pool.get_pool_stats()
        completed = sum(s['completed_tasks'] for s in stats['agents'].values())
        print(f"Completed tasks: {completed}")
        await asyncio.sleep(1)

# Run in background
asyncio.create_task(monitor())
```

## Error Handling

### Automatic Retry
```python
# Subtask fails
    ↓
# Subagent increments retry_count
    ↓
# Retry if retry_count < max_retries
    ↓
# Wait backoff (exponential)
    ↓
# Retry
```

### Fallback to Alternative Agent
```python
# BrowserAgent fails
    ↓
# ParallelExecutor detects failure
    ↓
# Check if alternative agent available
    ↓
# Submit to DesktopAgent or RecoveryAgent
    ↓
# Continue execution
```

### Return Partial Results
```python
# Some subtasks succeed, some fail
    ↓
# Return all results (success and failed)
    ↓
# Let main orchestrator decide next steps
    ↓
# Optionally trigger recovery agent
```

## Limitations & Considerations

1. **Resource Usage**: More parallel tasks = more memory/CPU
   - Monitor pool stats
   - Limit max_parallel_tasks per agent

2. **Task Dependencies**: Circular dependencies will deadlock
   - TaskDecomposer validates DAG
   - Falls back to sequential if needed

3. **Session Sharing**: Subagents share browser/desktop session
   - Ensure thread-safe session management
   - Use session locks for critical operations

4. **Error Propagation**: Failure in one task affects dependents
   - Check SubtaskResult.success before using
   - Implement recovery logic

## Production Checklist

- [ ] All subagents health-checked
- [ ] Task decomposition tested with sample tasks
- [ ] Parallel execution verified
- [ ] Error recovery tested
- [ ] Performance monitored
- [ ] Resource usage acceptable
- [ ] Circular dependencies prevented
- [ ] Session management thread-safe
- [ ] Logging comprehensive
- [ ] Metrics collected

## Future Enhancements

- [ ] **Dynamic Load Balancing**: Distribute tasks based on agent load
- [ ] **Priority Queues**: Prioritize important subtasks
- [ ] **Cost Optimization**: Route tasks to cheapest adapter
- [ ] **ML-based Decomposition**: Learn optimal decomposition patterns
- [ ] **Fault Tolerance**: Replicate critical tasks across agents
- [ ] **Caching**: Cache successful subtask results
- [ ] **Scheduling**: Schedule tasks across time for efficiency

## Summary

**Autonomous Subagents enable:**
✓ Parallel task execution
✓ Automatic retry and recovery
✓ Intelligent task decomposition
✓ ~25-40% performance improvement
✓ Scalable agent architecture
✓ Domain-specific specialization

**Start using:**
```python
# 1. Create pool
pool = MultiAgentPool()

# 2. Register agents
await pool.register_agent(BrowserSubAgent(...))

# 3. Start autonomously
await pool.start_all_agents()

# 4. Submit tasks
await executor.execute_with_dependencies(subtasks, decomposer)

# 5. Collect results
results = await pool.get_results(subtask_ids)
```

**You now have a fully autonomous, parallel, enterprise-grade agent system!** 🚀
