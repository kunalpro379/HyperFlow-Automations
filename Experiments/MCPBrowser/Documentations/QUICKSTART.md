# Quick Start Guide

Get the Unified Computer Agent running in 5 minutes.

## Prerequisites

- Python 3.11+
- Gemini API key (or OpenAI key)
- One of: CUA Driver, Playwright MCP, or other MCP server

## Installation

### 1. Clone and Install

```bash
cd unified-computer-agent
pip install -e .
```

### 2. Set Up Environment

```bash
cp .env.example .env
# Edit .env and add your API keys
export GEMINI_API_KEY=your_key_here
```

### 3. Configure MCP Servers

Edit `config/mcp_servers.yaml`:

```yaml
servers:
  computer_use:
    enabled: true
    command: "cua-driver"
    args: ["mcp"]
    capabilities: ["browser", "desktop"]
```

Or use Playwright:

```yaml
servers:
  playwright_mcp:
    enabled: true
    command: "npx"
    args: ["-y", "@playwright/mcp@latest"]
    capabilities: ["browser"]
```

## Run the Agent

### Option 1: FastAPI Server

```bash
python -m computer_agent.main

# Server starts at http://localhost:8000
# Docs at http://localhost:8000/docs
```

### Option 2: As Module

```python
import asyncio
from computer_agent.main import Agent

async def main():
    agent = Agent()
    await agent.initialize()
    
    # Use agent components
    # Get available tools
    tools = await agent.tool_router.discover_and_cache_tools()
    print(f"Available tools: {len(tools)}")
    
    # Create session
    session = await agent.session_manager.create_session(
        user_id="test_user",
        session_type="browser"
    )
    
    # List capabilities
    capabilities = agent.tool_router.get_all_capabilities()
    print(f"Capabilities: {capabilities}")
    
    await agent.shutdown()

asyncio.run(main())
```

## Quick Test

### 1. Check Health

```bash
curl http://localhost:8000/health
```

Expected response:
```json
{
  "status": "healthy",
  "version": "0.1.0",
  "mcp_servers": {...},
  "total_tools": 25,
  "active_sessions": 0
}
```

### 2. List Tools

```bash
curl http://localhost:8000/api/tools/list
```

### 3. Execute a Task

```bash
curl -X POST http://localhost:8000/api/tasks/execute \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "test_user",
    "task_description": "Navigate to google.com and search for python"
  }'
```

### 4. Check Task Status

```bash
curl http://localhost:8000/api/tasks/{task_id}
```

## Common Configurations

### Use Playwright Only

```yaml
# config/mcp_servers.yaml
servers:
  playwright_mcp:
    enabled: true
    command: "npx"
    args: ["-y", "@playwright/mcp@latest"]
    capabilities: ["browser"]
```

### Use CUA Driver (Browser + Desktop)

```yaml
servers:
  computer_use:
    enabled: true
    command: "cua-driver"
    args: ["mcp"]
    capabilities: ["browser", "desktop", "window_control", "screenshot"]
```

### Use Multiple Servers

```yaml
servers:
  computer_use:
    enabled: true
    command: "cua-driver"
    args: ["mcp"]
    capabilities: ["browser", "desktop"]
  
  windows_mcp:
    enabled: true
    command: "python"
    args: ["-m", "windows_mcp"]
    capabilities: ["windows_ui"]
```

### Change LLM Provider

Edit `config/app.yaml`:

```yaml
llm:
  provider: "gemini"  # or "openai_compatible"
  model: "gemini-2.0-flash"
  api_key: "${GEMINI_API_KEY}"
```

## Next Steps

### 1. Explore Available Endpoints

```bash
# Visit OpenAPI docs
http://localhost:8000/docs
```

### 2. Create Custom Workflows

Write Python scripts using the agent:

```python
from computer_agent.main import Agent
from computer_agent.agents.state import AgentState

async def my_workflow():
    agent = Agent()
    await agent.initialize()
    
    # Create a task
    state = AgentState(
        task_id="my_task_1",
        user_id="user_123",
        session_id="session_456",
        task_description="Open browser and navigate to example.com"
    )
    
    # Execute workflow
    result = await agent.agent_graph.execute(state)
    
    print(f"Task completed: {result.success}")
    print(f"Actions: {len(result.actions)}")
    
    await agent.shutdown()

asyncio.run(my_workflow())
```

### 3. Add Custom MCP Server

1. Add to `config/mcp_servers.yaml`
2. Set `enabled: true`
3. Restart agent
4. Tools auto-discovered

### 4. Implement Custom Authorization

Edit `config/policies.yaml` to define approval gates:

```yaml
approval_gates:
  require_approval:
    - action_type: "file.delete"
      severity: "high"
```

## Troubleshooting

### MCP Server Not Connecting

```bash
# Check if server is installed
cua-driver --version
# or
npx @playwright/mcp --version
```

### Tools Not Discovered

```python
# Debug tool discovery
tools = await agent.tool_router.discover_and_cache_tools()
print(f"Tools cached: {len(agent.tool_router.tool_cache)}")
```

### Task Execution Fails

1. Check health endpoint
2. Verify MCP server is healthy
3. Check logs in `./logs/agent.log`
4. Look at task summary for error details

### API Not Responding

```bash
# Check if server is running
curl http://localhost:8000/health

# Check logs
tail -f logs/agent.log

# Restart with debug mode
python -m computer_agent.main --debug
```

## Configuration Reference

### Agent Settings (`config/app.yaml`)

| Setting | Default | Description |
|---------|---------|-------------|
| `agent.task_timeout_seconds` | 300 | Max execution time per task |
| `agent.max_retries` | 3 | Retry attempts on failure |
| `agent.enable_verification` | true | Verify task results |
| `agent.enable_checkpointing` | true | Save workflow state |
| `session.session_ttl_seconds` | 3600 | Session expiration time |

### LLM Settings

| Setting | Default | Description |
|---------|---------|-------------|
| `llm.provider` | gemini | LLM to use |
| `llm.model` | gemini-2.0-flash | Model name |
| `llm.temperature` | 0.3 | LLM temperature |
| `llm.max_tokens` | 4096 | Max output tokens |

## Performance Tips

1. **Cache warming**: Agent auto-caches tools on startup
2. **Session reuse**: Use same session ID for related tasks
3. **Batch operations**: Group multiple actions in one task
4. **Tool prefetching**: Discover tools once, reuse discovery results
5. **Connection pooling**: MCP connections are pooled

## Security Best Practices

1. **Never commit API keys** - Use `.env` and environment variables
2. **Enable approval gates** for sensitive actions
3. **Check audit logs** for security events
4. **Validate task inputs** from external sources
5. **Restrict file operations** using policies
6. **Enable data redaction** in production

## Next Level: Production Deployment

See `ARCHITECTURE.md` for:
- Docker containerization
- Multi-server setup
- Database integration
- Advanced monitoring
- High availability configuration

## Support

- **Documentation**: See `ARCHITECTURE.md` for detailed info
- **Issues**: Check logs in `./logs/`
- **Debugging**: Enable verbose logging in `config/app.yaml`

Happy automating! 🚀
