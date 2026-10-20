# Unified Computer Agent

A **production-ready, modular Desktop + Browser Automation Agent** with plugin-based MCP architecture, LangGraph orchestration, and dynamic tool discovery.

No hardcoding. Configuration-driven. Ready to deploy.

## ✨ Key Features

- **No Hardcoding**: All MCP servers configured in YAML
- **Dynamic Tool Discovery**: Tools auto-discovered at runtime
- **LangGraph Orchestration**: Robust workflow with planning, execution, verification, and recovery
- **Multi-Server Support**: Use Playwright, CUA Driver, Windows MCP, or custom servers
- **Session Management**: Browser/desktop state with locks and checkpoints
- **Multiple LLM Providers**: Gemini, OpenAI, or others via provider abstraction
- **REST API**: FastAPI endpoints for easy integration
- **Security**: Approval gates, data redaction, audit logging
- **Error Recovery**: Automatic retries with checkpointing for resumable workflows

## 🏗️ Architecture

```
User Request (REST API / Python SDK)
    ↓
[LangGraph Agent Graph]
├── Understand Task
├── Plan (LLM)
├── Resolve Capabilities
├── Execute Actions (via MCP Tools)
├── Verify Results
├── Recover on Failure
└── Finalize

MCP Servers (Configuration-Driven):
├── CUA Driver (browser + desktop)
├── Playwright MCP (browser)
├── Windows MCP (Windows UI)
└── Your Custom Servers
```

See `ARCHITECTURE.md` for detailed design.

## 🚀 Quick Start

### 1. Install (1 minute)

```bash
pip install -e .
```

### 2. Configure (2 minutes)

Edit `config/mcp_servers.yaml`:

```yaml
servers:
  computer_use:
    enabled: true
    command: "cua-driver"  # or npx @playwright/mcp@latest
    args: ["mcp"]
    capabilities: ["browser", "desktop"]
```

### 3. Set API Key (1 minute)

```bash
export GEMINI_API_KEY=your_key_here
```

### 4. Run (1 minute)

```bash
python -m computer_agent.main
```

Server starts at `http://localhost:8000`

### 5. Test (1 minute)

```bash
# Health check
curl http://localhost:8000/health

# Execute task
curl -X POST http://localhost:8000/api/tasks/execute \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "test",
    "task_description": "Navigate to example.com"
  }'
```

See `QUICKSTART.md` for detailed setup.

## 📚 Documentation

| Document | Purpose |
|----------|---------|
| **QUICKSTART.md** | Get running in 5 minutes |
| **ARCHITECTURE.md** | Detailed design and components |
| **INTEGRATION.md** | Integrate with your system |
| **IMPLEMENTATION_CHECKLIST.md** | Step-by-step setup guide |
| **PROJECT_SUMMARY.md** | Complete overview |

## 📁 Project Structure

```
unified-computer-agent/
├── config/                    ← YAML configuration (NO CODE!)
│   ├── app.yaml
│   ├── mcp_servers.yaml      ← Define MCP servers here
│   └── policies.yaml         ← Security policies
│
├── src/computer_agent/
│   ├── core/                 ← Shared utilities
│   ├── mcp/                  ← MCP orchestration
│   │   ├── client_manager.py ← Dynamic connections
│   │   └── tool_router.py    ← Capability-based routing
│   ├── llm/                  ← LLM provider abstraction
│   ├── agents/               ← LangGraph workflow
│   │   ├── graph.py          ← Main orchestration
│   │   └── state.py          ← Task state machine
│   ├── sessions/             ← Session management
│   ├── api/                  ← FastAPI endpoints
│   └── main.py               ← Entry point
│
├── tests/                    ← Test suite
└── pyproject.toml            ← Dependencies
```

## 🔌 MCP Server Configuration

**No Python code changes needed!** Just edit `config/mcp_servers.yaml`:

```yaml
servers:
  # Browser + Desktop (all-in-one)
  computer_use:
    enabled: true
    command: "cua-driver"
    args: ["mcp"]
    capabilities: ["browser", "desktop"]
  
  # Browser only
  playwright_mcp:
    enabled: true
    command: "npx"
    args: ["-y", "@playwright/mcp@latest"]
    capabilities: ["browser"]
  
  # Windows UI Automation
  windows_mcp:
    enabled: false
    command: "python"
    args: ["-m", "windows_mcp"]
    capabilities: ["windows_ui"]
  
  # Your custom server
  custom_tools:
    enabled: false
    command: "python"
    args: ["-m", "your_mcp_server"]
    capabilities: ["custom"]
```

Change `enabled` values, restart agent, tools auto-discovered!

## 🔧 Configuration

### Application Settings (`config/app.yaml`)

```yaml
agent:
  task_timeout_seconds: 300      # Max execution time
  max_retries: 3                 # Retry attempts
  enable_verification: true      # Verify results
  enable_checkpointing: true     # Save workflow state

llm:
  provider: "gemini"            # gemini or openai_compatible
  model: "gemini-2.0-flash"
  temperature: 0.3              # Creative level
  max_tokens: 4096
```

### Security (`config/policies.yaml`)

```yaml
approval_gates:
  require_approval:
    - action_type: "file.delete"
      severity: "high"
    - action_type: "system.command"
      severity: "high"
```

## 📊 API Endpoints

### Health & Status
- `GET /health` - Full health check
- `GET /health/ready` - Readiness probe

### Tools
- `GET /api/tools/list` - List available tools
- `GET /api/tools/capabilities` - List capabilities
- `POST /api/tools/execute` - Execute tool directly
- `GET /api/tools/search?pattern=browser*` - Search tools

### Tasks
- `POST /api/tasks/execute` - Start new task
- `GET /api/tasks/{task_id}` - Get task status
- `GET /api/tasks/{task_id}/summary` - Detailed summary

### Sessions
- `POST /api/sessions/create` - Create session
- `GET /api/sessions/{session_id}` - Get session
- `DELETE /api/sessions/{session_id}` - Close session
- `GET /api/sessions` - List sessions

Interactive API docs: `http://localhost:8000/docs`

## 💻 Python Usage

### HTTP Client

```python
import httpx

client = httpx.Client(base_url="http://localhost:8000")

# Create task
task = client.post("/api/tasks/execute", json={
    "user_id": "user_1",
    "task_description": "Navigate to google.com"
}).json()

# Poll status
import time
while True:
    status = client.get(f"/api/tasks/{task['task_id']}").json()
    if status.get("completed_at"):
        break
    time.sleep(1)

print(f"Success: {status['success']}")
```

### Direct Module Usage

```python
import asyncio
from computer_agent.main import Agent
from computer_agent.agents.state import AgentState

async def main():
    agent = Agent()
    await agent.initialize()
    
    state = AgentState(
        task_id="task_1",
        user_id="user_1",
        session_id="session_1",
        task_description="Your automation task"
    )
    
    result = await agent.agent_graph.execute(state)
    print(f"Completed: {result.success}")
    
    await agent.shutdown()

asyncio.run(main())
```

See `INTEGRATION.md` for more patterns.

## 🔄 Workflow

Tasks flow through LangGraph:

```
1. Understand Task
   ├─ Load available tools
   └─ Parse requirements

2. Plan (LLM)
   ├─ Create execution plan
   ├─ Identify required tools
   └─ Determine sequence

3. Resolve Capabilities
   ├─ Map plan to available capabilities
   └─ Check tool availability

4. Execute Actions
   ├─ Call tool via MCP
   ├─ Record action
   └─ Observe result

5. Verify Results
   ├─ LLM validates outcome
   └─ Check success criteria

6. Recover on Failure
   ├─ Load checkpoint
   ├─ Retry with adaptations
   └─ Escalate if max retries exceeded

7. Finalize
   ├─ Save results
   ├─ Close session
   └─ Return to user
```

## 🛡️ Security

- **Approval Gates**: Block sensitive actions pending approval
- **Data Redaction**: Auto-mask passwords, tokens, API keys
- **Audit Logging**: All security events logged
- **Session Locks**: Prevent concurrent ops on same session
- **RBAC Ready**: Role-based access control support

## 🚢 Deployment

### Docker

```bash
docker build -t computer-agent:latest .
docker run -p 8000:8000 -e GEMINI_API_KEY=your_key computer-agent:latest
```

### Docker Compose

```yaml
version: "3.8"
services:
  agent:
    build: .
    ports: ["8000:8000"]
    environment:
      GEMINI_API_KEY: ${GEMINI_API_KEY}
    volumes:
      - ./config:/app/config
      - ./logs:/app/logs
  
  redis:
    image: redis:latest
    ports: ["6379:6379"]
```

## 🔧 Customization

### Add New MCP Server

1. Edit `config/mcp_servers.yaml`
2. Add server entry
3. Set `enabled: true`
4. Restart agent
5. Done! Tools auto-discovered

### Add New LLM Provider

1. Create provider class in `src/computer_agent/llm/router.py`
2. Extend `LLMProvider` base class
3. Register in `LLMRouter.__init__()`
4. Update config

### Add Workflow Nodes

1. Edit `src/computer_agent/agents/graph.py`
2. Add node method
3. Connect to graph
4. Deploy

## 📊 Monitoring

### Health Check

```bash
curl http://localhost:8000/health | python -m json.tool
```

### Check Logs

```bash
tail -f logs/agent.log        # Main logs
tail -f logs/audit.log        # Security events
```

### Debug Tools

```python
agent = Agent()
await agent.initialize()

# List all tools
for name in agent.tool_router.tool_cache:
    print(name)

# List capabilities
print(agent.tool_router.get_all_capabilities())

# Check server health
health = await agent.mcp_manager.health_check_all()
```

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| Tools not discovered | Check MCP server installed, configured, and running |
| API key error | Verify `GEMINI_API_KEY` in `.env` and environment |
| Connection failed | Check port 8000 is free, restart agent |
| Task times out | Increase `AGENT_TASK_TIMEOUT_SECONDS` in config |
| Tools not found | Verify MCP server command and args in YAML config |

See `IMPLEMENTATION_CHECKLIST.md` for detailed troubleshooting.

## 📦 Dependencies

- **langgraph** - Orchestration and checkpointing
- **fastapi** - REST API
- **mcp** - Tool discovery protocol
- **pydantic** - Configuration validation
- **structlog** - Structured logging
- **google-genai** - Gemini LLM (configurable)

## 🎯 Use Cases

- 📱 Browser automation (testing, scraping, workflow)
- 🖥️ Desktop automation (UI testing, task automation)
- 🔄 Workflow orchestration (multi-step processes)
- 📊 Data extraction (structured and unstructured)
- 🤖 Autonomous agents (goal-driven automation)

## 🚀 Next Steps

1. **Start Here**: Read `QUICKSTART.md` (5 minutes)
2. **Understand**: Review `ARCHITECTURE.md` for design
3. **Integrate**: Follow `INTEGRATION.md` for your use case
4. **Deploy**: Use `IMPLEMENTATION_CHECKLIST.md` for production

## 📄 License

MIT - Open source and free to modify

## 🤝 Contributing

This is your codebase. Extend it with:
- Custom MCP servers
- New LLM providers
- Additional workflow nodes
- Domain-specific capabilities

See `ARCHITECTURE.md` for extension points.

## 💬 Support

- 📖 **Docs**: Check the documentation files
- 🐛 **Issues**: Review `logs/agent.log` for errors
- 💡 **Questions**: See `INTEGRATION.md` for examples
- 🔧 **Setup**: Follow `IMPLEMENTATION_CHECKLIST.md`

---

**Ready to automate?** Start with `QUICKSTART.md` →

Built for production. Designed for extensibility. Ready to scale. 🚀
