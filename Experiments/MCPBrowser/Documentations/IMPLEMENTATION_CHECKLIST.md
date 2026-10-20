# Implementation Checklist

Complete guide to set up and run the Unified Computer Agent.

## Phase 1: Setup ✓ (Done for you)

- [x] Project structure scaffolded
- [x] Core modules created
- [x] Configuration files added
- [x] API endpoints defined
- [x] LangGraph workflow defined
- [x] MCP client manager implemented
- [x] Tool router created
- [x] Session manager implemented
- [x] Documentation written

## Phase 2: Installation (5 minutes)

### Step 1: Install Dependencies

```bash
cd "WorkflowEngine/Backend/MCPs/MCPBrowser"
pip install -e .
```

**OR** install specific requirements:

```bash
pip install -r requirements.txt
```

### Step 2: Configure Environment

```bash
# Copy example to .env
cp .env.example .env

# Edit .env with your values
# Most important: GEMINI_API_KEY (or your LLM provider key)
```

### Step 3: Choose and Configure MCP Server

**Option A: CUA Driver (Browser + Desktop)**

```bash
# Install CUA Driver (if not already installed)
pip install cua-driver
# or
npm install -g @cua-driver/cli

# Verify installation
cua-driver --version
```

Edit `config/mcp_servers.yaml`:
```yaml
servers:
  computer_use:
    enabled: true
    command: "cua-driver"
    args: ["mcp"]
```

**Option B: Playwright MCP (Browser Only)**

```bash
# No additional installation needed
# Playwright MCP uses npx which should already be available
npx @playwright/mcp --version
```

Edit `config/mcp_servers.yaml`:
```yaml
servers:
  playwright_mcp:
    enabled: true
    command: "npx"
    args: ["-y", "@playwright/mcp@latest"]
```

### Step 4: Create Data Directories

```bash
mkdir -p data/profiles data/screenshots logs
```

## Phase 3: Verification (2 minutes)

### Test 1: Start the Agent

```bash
python -m computer_agent.main
```

Expected output:
```
INFO:root:Initializing Unified Computer Agent...
INFO:root:LLM router initialized
INFO:root:Connected to 1 MCP servers
INFO:root:Discovered and cached 25 tools
INFO:root:✓ Agent initialization complete
...
INFO:uvicorn.server:Uvicorn running on http://0.0.0.0:8000
```

### Test 2: Health Check

```bash
curl http://localhost:8000/health
```

Expected response:
```json
{
  "status": "healthy",
  "version": "0.1.0",
  "mcp_servers": {
    "computer_use": {
      "name": "Computer Use Driver",
      "enabled": true,
      "connected": true,
      "health": true,
      "tools_count": 25,
      "capabilities": ["browser", "desktop"]
    }
  },
  "total_tools": 25,
  "active_sessions": 0
}
```

### Test 3: List Tools

```bash
curl http://localhost:8000/api/tools/list | python -m json.tool
```

Should return list of available tools.

### Test 4: Create Session

```bash
curl -X POST http://localhost:8000/api/sessions/create \
  -H "Content-Type: application/json" \
  -d '{"user_id": "test_user", "session_type": "browser"}'
```

Should return:
```json
{
  "session_id": "...",
  "user_id": "test_user",
  "session_type": "browser",
  "created_at": 1234567890.0,
  "is_active": true
}
```

## Phase 4: First Task (5 minutes)

### Simple Browser Task

```bash
curl -X POST http://localhost:8000/api/tasks/execute \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "test_user",
    "task_description": "Navigate to example.com and check the title"
  }'
```

Response:
```json
{
  "task_id": "abc123...",
  "status": "pending",
  "created_at": 1234567890.0
}
```

### Poll Task Status

```bash
curl http://localhost:8000/api/tasks/abc123...
```

Check status field for: pending → executing → completed/failed

## Phase 5: Configuration Customization

### Modify Agent Settings

Edit `config/app.yaml`:

```yaml
agent:
  task_timeout_seconds: 600  # Increase timeout
  max_retries: 5            # More retries
  enable_verification: true # Always verify
```

### Add More MCP Servers

Edit `config/mcp_servers.yaml`:

```yaml
servers:
  computer_use:
    enabled: true
    command: "cua-driver"
    args: ["mcp"]
    capabilities: ["browser", "desktop"]
  
  playwright_mcp:
    enabled: false  # Disabled
    command: "npx"
    args: ["-y", "@playwright/mcp@latest"]
    capabilities: ["browser"]
  
  windows_mcp:
    enabled: false  # Add later if needed
```

### Set Approval Gates

Edit `config/policies.yaml`:

```yaml
approval_gates:
  require_approval:
    - action_type: "file.delete"
      severity: "high"
    - action_type: "system.command"
      severity: "high"
```

## Phase 6: Integration

### Option A: Direct Python Usage

```python
import asyncio
from computer_agent.main import Agent
from computer_agent.agents.state import AgentState

async def main():
    agent = Agent()
    await agent.initialize()
    
    state = AgentState(
        task_id="test_1",
        user_id="user_1",
        session_id="session_1",
        task_description="Your task here"
    )
    
    result = await agent.agent_graph.execute(state)
    print(f"Success: {result.success}")
    
    await agent.shutdown()

asyncio.run(main())
```

### Option B: HTTP API (Recommended)

Use any HTTP client (curl, Python requests, etc.) to call endpoints.

### Option C: Integration with Existing System

See `INTEGRATION.md` for patterns to integrate with WorkflowEngine or other systems.

## Phase 7: Monitoring & Debugging

### Check Logs

```bash
# Main application logs
tail -f logs/agent.log

# Audit logs (security events)
tail -f logs/audit.log
```

### Debug Tool Discovery

```python
from computer_agent.main import Agent

agent = Agent()
await agent.initialize()

# Print all discovered tools
for tool_name, tool in agent.tool_router.tool_cache.items():
    print(f"{tool_name}: {tool.description}")

# Print capabilities
print(f"Capabilities: {agent.tool_router.get_all_capabilities()}")

# Print servers
for server_name, config in agent.mcp_manager.server_configs.items():
    print(f"{server_name}: enabled={config.enabled}, caps={config.capabilities}")
```

### Health Check with Details

```python
# Check server health
health = await agent.mcp_manager.health_check_all()
for server, is_healthy in health.items():
    print(f"{server}: {'✓' if is_healthy else '✗'}")

# Get session stats
stats = await agent.session_manager.get_session_stats()
print(f"Active sessions: {stats['active_sessions']}")
print(f"Browser sessions: {stats['browser_sessions']}")
```

## Phase 8: Troubleshooting

### Issue: Tools Not Discovered

**Symptoms**: `total_tools: 0` in health check

**Solution**:
1. Check MCP server is running: `cua-driver --version`
2. Check config has correct command
3. Review logs: `tail -f logs/agent.log`
4. Manually test MCP server connection

### Issue: MCP Server Connection Failed

**Symptoms**: `connected: false` in health check

**Solution**:
1. Verify server is installed
2. Test command in terminal: `cua-driver mcp`
3. Check environment variables
4. Check network/firewall if remote

### Issue: Task Execution Fails

**Symptoms**: Task returns `success: false`

**Solution**:
1. Check task summary: `GET /api/tasks/{task_id}/summary`
2. Review logs for error messages
3. Verify tool exists: `GET /api/tools/list`
4. Check if tool requires approval

### Issue: API Not Starting

**Symptoms**: Port 8000 already in use

**Solution**:
1. Change port in `.env`: `API_PORT=8001`
2. Or kill process: `lsof -ti:8000 | xargs kill -9`

### Issue: API Key Errors

**Symptoms**: "API key not provided" or auth failure

**Solution**:
1. Check `.env` has correct key
2. Verify `GEMINI_API_KEY` is set
3. Test key validity with LLM provider
4. Check environment variables loaded: `echo $GEMINI_API_KEY`

## Phase 9: Performance Tuning

### Increase Concurrency

Edit `config/app.yaml`:
```yaml
api:
  workers: 4  # More than 1 for production
```

### Optimize Tool Caching

Edit `config/mcp_servers.yaml`:
```yaml
tool_discovery:
  cache_ttl_minutes: 120  # Cache longer
```

### Session Management

Edit `config/app.yaml`:
```yaml
agent:
  session_ttl_seconds: 7200  # 2 hour sessions
  checkpoint_interval: 10    # Save checkpoint every 10 actions
```

## Phase 10: Production Deployment

### Docker

```bash
# Build image
docker build -t computer-agent:latest .

# Run container
docker run -p 8000:8000 \
  -e GEMINI_API_KEY=your_key \
  -v ./config:/app/config \
  -v ./logs:/app/logs \
  computer-agent:latest
```

### Docker Compose

```bash
docker-compose up -d
```

### Kubernetes

```bash
kubectl apply -f k8s/deployment.yaml
kubectl expose deployment computer-agent --type=LoadBalancer
```

## Checklist Summary

### Before Running

- [ ] Dependencies installed (`pip install -e .`)
- [ ] `.env` file created with API keys
- [ ] MCP server configured in `config/mcp_servers.yaml`
- [ ] Data directories created (`mkdir -p data logs`)

### First Run

- [ ] Agent starts without errors
- [ ] Health check returns 200
- [ ] Tools are discovered (total_tools > 0)
- [ ] Can create session
- [ ] Can list tools

### Integration

- [ ] API endpoints tested
- [ ] Task execution works
- [ ] Sessions are created and managed
- [ ] Logs are written
- [ ] Configuration changes apply without restart

### Production

- [ ] Monitoring configured
- [ ] Logging enabled
- [ ] Error handling tested
- [ ] Security policies set
- [ ] Performance tuned
- [ ] Backup/recovery tested

## Quick Reference

### Important Files

| File | Purpose |
|------|---------|
| `config/app.yaml` | Application settings |
| `config/mcp_servers.yaml` | MCP server definitions |
| `config/policies.yaml` | Security policies |
| `.env` | Environment variables |
| `src/computer_agent/main.py` | Entry point |
| `logs/agent.log` | Application logs |
| `logs/audit.log` | Security events |

### Key Endpoints

| Endpoint | Purpose |
|----------|---------|
| `GET /health` | Health check |
| `GET /api/tools/list` | List tools |
| `POST /api/tasks/execute` | Start task |
| `GET /api/tasks/{id}` | Task status |
| `POST /api/sessions/create` | Create session |

### Common Commands

```bash
# Start agent
python -m computer_agent.main

# Check health
curl http://localhost:8000/health

# List tools
curl http://localhost:8000/api/tools/list

# Run tests
pytest tests/

# Show logs
tail -f logs/agent.log
```

## Need Help?

1. **Documentation**: Read ARCHITECTURE.md and QUICKSTART.md
2. **Integration**: See INTEGRATION.md for your use case
3. **Logs**: Check `logs/agent.log` for errors
4. **API Docs**: Visit `http://localhost:8000/docs` when running
5. **Health**: Use `GET /health` to debug issues

---

**You're all set!** 🚀 The agent is ready to use.

Follow the phases above to go from installation to production.
