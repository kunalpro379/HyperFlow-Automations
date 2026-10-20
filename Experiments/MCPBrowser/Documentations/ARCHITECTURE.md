# Unified Computer Agent - Architecture

A production-ready Desktop + Browser Automation Agent with plugin-based MCP architecture, LangGraph orchestration, and dynamic tool discovery.

## Core Design Principles

1. **No Hardcoding**: All MCP server configurations in YAML
2. **Plugin-Based**: Add/remove MCP servers without code changes
3. **Dynamic Tool Discovery**: Tools automatically discovered at runtime
4. **Modular Design**: Clear separation of concerns
5. **Async-First**: Full async/await implementation
6. **Checkpointing**: LangGraph enables resumable workflows

## Architecture Overview

```
API / CLI Request
    ↓
[LangGraph Agent Graph]
├── Understand Task
├── Plan (LLM)
├── Resolve Capabilities
├── Execute Actions (Tool Router → MCP Servers)
├── Verify Results
├── Recover on Failure
└── Finalize

Components:
├── LLM Router (Gemini, OpenAI, etc.)
├── MCP Client Manager (dynamic server connections)
├── Tool Router (capability-based tool resolution)
├── Tool Discovery (runtime schema caching)
├── Session Manager (browser/desktop state)
├── FastAPI Server (REST endpoints)
└── Audit Logging (security events)
```

## Directory Structure

```
unified-computer-agent/
├── config/
│   ├── app.yaml          # Application configuration
│   ├── mcp_servers.yaml  # MCP server definitions (NO HARDCODING!)
│   ├── policies.yaml     # Security policies
│   └── logging.yaml      # Logging configuration
│
├── src/computer_agent/
│   ├── core/
│   │   ├── config.py         # Configuration loading
│   │   ├── exceptions.py     # Custom exceptions
│   │   └── logging.py        # Structured logging
│   │
│   ├── mcp/
│   │   ├── client_manager.py # Dynamic MCP connections
│   │   ├── tool_router.py    # Capability-based tool routing
│   │   └── discovery.py      # Tool discovery
│   │
│   ├── llm/
│   │   └── router.py         # LLM provider abstraction
│   │
│   ├── agents/
│   │   ├── graph.py          # LangGraph workflow
│   │   └── state.py          # Task execution state
│   │
│   ├── sessions/
│   │   └── manager.py        # Session lifecycle
│   │
│   ├── api/
│   │   ├── app.py            # FastAPI factory
│   │   ├── schemas.py        # Request/response schemas
│   │   ├── middleware.py     # HTTP middleware
│   │   └── routes/           # Endpoint handlers
│   │       ├── health.py
│   │       ├── tools.py
│   │       ├── task.py
│   │       └── sessions.py
│   │
│   └── main.py               # Application entry point
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
│
└── pyproject.toml            # Python dependencies
```

## Key Components

### 1. MCP Client Manager (`mcp/client_manager.py`)

**Responsibility**: Manage connections to configured MCP servers

```python
# NO hardcoded server commands!
# Configuration is YAML-driven:
servers:
  computer_use:
    enabled: true
    command: "cua-driver"
    args: ["mcp"]
    capabilities: ["browser", "desktop"]
```

**Features**:
- Connects to multiple MCP servers
- Health checks
- Automatic reconnection
- Tool discovery and caching

### 2. Tool Router (`mcp/tool_router.py`)

**Responsibility**: Route tool calls to appropriate servers based on capability

**Features**:
- Capability-based tool resolution
- Tool discovery and filtering
- LLM-friendly formatting
- Argument validation

### 3. LangGraph Agent Graph (`agents/graph.py`)

**Responsibility**: Orchestrate task execution workflow

**Flow**:
1. Understand task
2. Create plan (LLM)
3. Resolve required capabilities
4. Execute actions (MCP tools)
5. Verify results
6. Recover on failure
7. Finalize

**Features**:
- Checkpointing for resumability
- Retry logic
- Error recovery
- Task state tracking

### 4. Session Manager (`sessions/manager.py`)

**Responsibility**: Manage browser and desktop sessions

**Features**:
- Session creation/lifecycle
- Exclusive locks (prevent concurrent ops)
- Browser profile management
- Action recording
- Checkpoint support

### 5. LLM Router (`llm/router.py`)

**Responsibility**: Abstract LLM providers (Gemini, OpenAI, etc.)

**Supported Providers**:
- Gemini (Google)
- OpenAI-compatible APIs
- Easy to add more

## Configuration

### MCP Servers Configuration (`config/mcp_servers.yaml`)

```yaml
servers:
  computer_use:
    enabled: true          # Enable/disable without code changes
    transport: "stdio"
    command: "cua-driver"
    args: ["mcp"]
    capabilities: ["browser", "desktop"]
    timeout_seconds: 30
    retry_attempts: 3
    health_check:
      enabled: true
      interval_seconds: 60

  playwright_mcp:
    enabled: false         # Can add/remove servers anytime
    command: "npx"
    args: ["-y", "@playwright/mcp@latest"]
    capabilities: ["browser"]
```

### Application Configuration (`config/app.yaml`)

- Agent settings (timeouts, retries, checkpointing)
- LLM provider selection
- Database connections
- Security policies
- Observability settings

## Data Flow

### Task Execution Flow

```
User Request
    ↓
Create AgentState
    ↓
[LangGraph Graph]
├── Node: understand_task
│   └── Load available tools
│
├── Node: plan_task
│   └── LLM creates execution plan
│
├── Node: resolve_capabilities
│   └── Tool Router maps needed capabilities
│
├── Conditional: can execute?
│   └── If no tools available → finalize
│
├── Node: execute_action
│   └── Tool Router → MCP Manager → Selected Server → Tool Call
│
├── Node: verify_result
│   └── LLM validates outcome
│
├── Conditional: verification passed?
│   └── If failed → recover
│
├── Node: recover_task
│   └── Restore from checkpoint, retry
│
└── Node: finalize
    └── Return result to user
```

## Tool Execution Pipeline

```
1. Agent decides to use tool
    ↓
2. Tool Router finds tool by name
    ↓
3. Tool Router identifies server (by capability)
    ↓
4. Tool Router validates arguments
    ↓
5. MCP Client Manager calls tool on server
    ↓
6. Tool executes in MCP server
    ↓
7. Result returned to Agent
    ↓
8. Action recorded in session
    ↓
9. Observation added to state
```

## Session Management

### Browser Session Lifecycle

```
create_session()
    ↓
[Session Created]
    ├── Session ID, User ID
    ├── Browser context (engine, profile)
    ├── Active tabs/pages
    └── Action history
    ↓
[Acquire Lock] → Execute actions → Release lock
    ↓
[Task Execution]
    ├── Record actions
    ├── Save checkpoints
    ├── Track errors
    └── Maintain state
    ↓
close_session() or TTL expires
    ↓
[Session Closed]
```

### Concurrency Control

```
acquire_lock(session_id)
    ↓
while locked:
    ├── Execute only one workflow
    └── Queue other requests
    ↓
release_lock(session_id)
```

## Error Handling & Recovery

### Retry Strategy

```
Action fails
    ↓
Increment retry counter
    ↓
Save checkpoint
    ↓
Restore from checkpoint
    ↓
Retry with adapted plan
    ↓
Max retries reached?
    └── If yes → Mark failed
    └── If no → Continue
```

### Recovery Workflow

```
execute_action() fails
    ↓
add_error() records error
    ↓
_should_retry() checks conditions
    ↓
_recover_task() node:
├── Load checkpoint
├── Reset step counter
├── Adapt plan
└── Retry execution
```

## Security & Policies

### Approval Gates

```yaml
approval_gates:
  require_approval:
    - action_type: "file.delete"
      severity: "high"
    - action_type: "system.command"
      severity: "high"
```

Actions marked for approval are blocked until approved.

### Data Redaction

Sensitive patterns detected:
- Passwords
- API keys
- Tokens
- Credit cards
- SSNs

Automatically masked in logs and responses.

## Observability

### Logging

- Structured logging with JSON output
- Separate audit log for security events
- Per-component log levels
- Rotation and retention

### Metrics

- Tool execution count/duration
- Task success/failure rates
- Session creation/cleanup
- Error frequencies

### Tracing

- Optional OpenTelemetry integration
- Full request tracing
- Error tracing with context

## API Endpoints

### Health

- `GET /health` - Full health check
- `GET /health/ready` - Readiness probe

### Tools

- `GET /api/tools/list` - List available tools
- `GET /api/tools/capabilities` - List capabilities
- `POST /api/tools/execute` - Execute tool directly
- `GET /api/tools/search` - Search tools by pattern

### Tasks

- `POST /api/tasks/execute` - Start new task
- `GET /api/tasks/{task_id}` - Get task status
- `GET /api/tasks/{task_id}/summary` - Detailed summary

### Sessions

- `POST /api/sessions/create` - Create session
- `GET /api/sessions/{session_id}` - Get session
- `DELETE /api/sessions/{session_id}` - Close session
- `GET /api/sessions` - List sessions

## Extension Points

### Adding New MCP Server

1. Edit `config/mcp_servers.yaml`
2. Add new server entry
3. Set `enabled: true`
4. Agent auto-discovers tools at next startup

### Adding New LLM Provider

1. Create new provider class inheriting from `LLMProvider`
2. Implement `generate()` and `parse_json()` methods
3. Register in `LLMRouter.__init__()`
4. Update config to select provider

### Adding Custom Capabilities

1. Extend capability mapping in `mcp_servers.yaml`
2. Create new nodes in agent graph
3. Implement capability-specific logic

## Performance Considerations

- **Tool caching**: Tools cached with TTL (60s default)
- **Connection pooling**: MCP server connections reused
- **Async execution**: All I/O non-blocking
- **Session cleanup**: Automatic TTL-based cleanup
- **Checkpoint optimization**: Save only when needed

## Deployment

### Docker

```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY pyproject.toml .
RUN pip install -e .
COPY config/ config/
CMD ["python", "-m", "computer_agent.main"]
```

### Environment Variables

```bash
GEMINI_API_KEY=xxxx
LLM_PROVIDER=gemini
APP_ENVIRONMENT=production
```

## Future Enhancements

- [ ] Multi-agent coordination
- [ ] Advanced memory (Mem0 integration)
- [ ] Workflow persistence (SQL Server)
- [ ] Advanced approval workflows
- [ ] Performance monitoring dashboard
- [ ] Tool marketplace/registry
