# Integration Guide

How to integrate the Unified Computer Agent into your existing WorkflowEngine.

## Overview

The agent is designed as a modular service that plugs into larger systems. Three integration patterns:

1. **HTTP API** - Call agent endpoints from anywhere
2. **Python Module** - Use agent components in your code
3. **MCP Gateway** - Chain MCP servers for complex workflows

## Pattern 1: HTTP API Integration

### Setup

Start the agent server:

```bash
cd WorkflowEngine/Backend/MCPs/MCPBrowser
python -m computer_agent.main
```

Server runs on `http://localhost:8000`

### From Your Workflow Engine

```python
import httpx

class ComputerAgentClient:
    def __init__(self, base_url="http://localhost:8000"):
        self.client = httpx.Client(base_url=base_url)
    
    def create_task(self, user_id: str, task_description: str, session_id: str = None):
        """Start a new task"""
        response = self.client.post("/api/tasks/execute", json={
            "user_id": user_id,
            "task_description": task_description,
            "session_id": session_id,
        })
        return response.json()
    
    def get_task_status(self, task_id: str):
        """Poll task status"""
        response = self.client.get(f"/api/tasks/{task_id}")
        return response.json()
    
    def list_tools(self, capability: str = None):
        """Get available tools"""
        response = self.client.get("/api/tools/list", params={"capability": capability})
        return response.json()
    
    def execute_tool(self, tool_name: str, arguments: dict):
        """Execute a tool directly"""
        response = self.client.post("/api/tools/execute", json={
            "tool_name": tool_name,
            "arguments": arguments,
        })
        return response.json()


# Usage in your workflow
def my_workflow_step():
    client = ComputerAgentClient()
    
    # Start browser automation task
    task = client.create_task(
        user_id="workflow_user_1",
        task_description="Navigate to example.com and extract all links"
    )
    
    task_id = task["task_id"]
    
    # Poll until done
    import time
    while True:
        status = client.get_task_status(task_id)
        if status["completed_at"]:
            break
        time.sleep(1)
    
    if status["success"]:
        return status["result"]
    else:
        raise Exception(f"Task failed: {status['message']}")
```

## Pattern 2: Python Module Integration

### Direct Component Usage

```python
import asyncio
from computer_agent.main import Agent
from computer_agent.agents.state import AgentState

async def execute_workflow_step():
    # Initialize agent once
    agent = Agent()
    await agent.initialize()
    
    try:
        # Create a task
        state = AgentState(
            task_id="workflow_123",
            user_id="your_user",
            session_id="session_456",
            task_description="Click button and capture screenshot"
        )
        
        # Execute using LangGraph
        result = await agent.agent_graph.execute(state)
        
        # Access results
        print(f"Success: {result.success}")
        print(f"Actions: {result.actions}")
        print(f"Errors: {result.error_history}")
        
        return result
        
    finally:
        await agent.shutdown()

# Run async
result = asyncio.run(execute_workflow_step())
```

### Reuse Agent Instance

```python
# In your application initialization
_agent = None

async def get_agent():
    global _agent
    if _agent is None:
        _agent = Agent()
        await _agent.initialize()
    return _agent

# Then in workflow steps
async def workflow_step_1():
    agent = await get_agent()
    tools = list(agent.tool_router.tool_cache.keys())
    return tools

async def workflow_step_2():
    agent = await get_agent()
    capabilities = agent.tool_router.get_all_capabilities()
    return capabilities
```

## Pattern 3: MCP Gateway Integration

Connect agent as MCP server in another system:

```python
# Expose agent tools as MCP server
from fastmcp import FastMCP
from computer_agent.main import Agent

app = FastMCP("computer-agent-gateway")

_agent = None

@app.resource("mcp://agent/tools")
async def list_tools(capability: str = None):
    """List available tools as MCP resource"""
    agent = _agent or await get_agent()
    return await agent.tool_router.list_available_tools(capability)

@app.tool()
async def execute_browser_task(task_description: str, session_id: str = None):
    """Execute browser automation task"""
    agent = _agent or await get_agent()
    
    state = AgentState(
        task_id=uuid.uuid4().hex,
        user_id="mcp_client",
        session_id=session_id or uuid.uuid4().hex,
        task_description=task_description,
    )
    
    result = await agent.agent_graph.execute(state)
    return {
        "success": result.success,
        "result": result.result,
        "actions_count": len(result.actions),
    }

if __name__ == "__main__":
    app.run(stdio=True)
```

## Integration with WorkflowEngine

### 1. Add Agent Node to Your DAG

```python
from computer_agent.main import Agent

class ComputerAgentNode:
    def __init__(self):
        self.agent = None
    
    async def initialize(self):
        self.agent = Agent()
        await self.agent.initialize()
    
    async def execute(self, task_input):
        # task_input = {
        #     "user_id": "workflow_user",
        #     "task_description": "...",
        #     "session_id": "..."
        # }
        
        from computer_agent.agents.state import AgentState
        import uuid
        
        state = AgentState(
            task_id=task_input.get("task_id", uuid.uuid4().hex),
            user_id=task_input["user_id"],
            session_id=task_input.get("session_id", uuid.uuid4().hex),
            task_description=task_input["task_description"],
        )
        
        result = await self.agent.agent_graph.execute(state)
        
        return {
            "status": result.status.value,
            "success": result.success,
            "result": result.result,
            "actions": len(result.actions),
            "errors": len(result.error_history),
        }
    
    async def cleanup(self):
        if self.agent:
            await self.agent.shutdown()


# In your workflow DAG
def create_workflow():
    # ... existing nodes ...
    
    agent_node = ComputerAgentNode()
    
    # Use in your DAG
    dag.add_node("computer_agent", agent_node)
    dag.add_edge("prepare_input", "computer_agent")
    dag.add_edge("computer_agent", "process_results")
    
    return dag
```

### 2. Add Custom MCP Server for Your Tools

```python
# In config/mcp_servers.yaml
servers:
  your_custom_tools:
    enabled: true
    command: "python"
    args: ["-m", "your_mcp_server"]
    capabilities: ["custom_workflow_tools"]
```

The agent will auto-discover tools from your custom server.

### 3. Extend Agent for Workflow-Specific Logic

```python
# custom_agent.py
from computer_agent.main import Agent
from computer_agent.agents.graph import AgentGraph

class WorkflowSpecificAgent(Agent):
    async def initialize(self):
        await super().initialize()
        
        # Add custom workflow context
        self.workflow_context = {}
    
    async def execute_workflow_task(self, workflow_task):
        """Execute task with workflow context"""
        from computer_agent.agents.state import AgentState
        
        state = AgentState(
            task_id=workflow_task["id"],
            user_id=workflow_task["user"],
            session_id=workflow_task.get("session_id"),
            task_description=workflow_task["description"],
        )
        
        # Add workflow context to state
        state.context = {
            "workflow_id": workflow_task["workflow_id"],
            "step_number": workflow_task["step"],
            **self.workflow_context
        }
        
        return await self.agent_graph.execute(state)
```

## Data Flow Example

### Scenario: Multi-Step Workflow

```
WorkflowEngine
    ↓
Step 1: Prepare task data
    ↓
Step 2: Create agent task
    POST /api/tasks/execute
    ↓
Agent:
├── Plans execution
├── Discovers tools
├── Executes actions
├── Verifies results
└── Returns status
    ↓
Step 3: Poll task status
    GET /api/tasks/{task_id}
    ↓
Step 4: Process results
    ├── Extract data
    ├── Update workflow state
    └── Trigger next step
    ↓
Step 5: Close session (optional)
    DELETE /api/sessions/{session_id}
```

## Configuration for Integration

### Minimal Setup

Edit `config/mcp_servers.yaml`:

```yaml
servers:
  computer_use:
    enabled: true
    command: "cua-driver"  # or your server
    args: ["mcp"]
    capabilities: ["browser", "desktop"]
```

Edit `config/app.yaml`:

```yaml
app:
  environment: "production"
  log_level: "INFO"

llm:
  provider: "gemini"
  model: "gemini-2.0-flash"
  api_key: "${GEMINI_API_KEY}"

agent:
  task_timeout_seconds: 300
  max_retries: 3
```

### Advanced: Multi-Instance Setup

```python
# agent_pool.py
from computer_agent.main import Agent
import asyncio
from concurrent.futures import ThreadPoolExecutor

class AgentPool:
    def __init__(self, pool_size=3):
        self.pool_size = pool_size
        self.agents = []
        self.executor = ThreadPoolExecutor(max_workers=pool_size)
    
    async def initialize(self):
        for i in range(self.pool_size):
            agent = Agent()
            await agent.initialize()
            self.agents.append(agent)
    
    async def execute_task(self, task_input):
        """Execute task on available agent"""
        # Round-robin or load-based selection
        agent = self.agents[0]  # Simple selection
        
        from computer_agent.agents.state import AgentState
        import uuid
        
        state = AgentState(
            task_id=uuid.uuid4().hex,
            user_id=task_input["user_id"],
            session_id=task_input.get("session_id", uuid.uuid4().hex),
            task_description=task_input["task_description"],
        )
        
        return await agent.agent_graph.execute(state)
    
    async def shutdown(self):
        for agent in self.agents:
            await agent.shutdown()
```

## Error Handling & Resilience

```python
async def execute_with_fallback(agent, state):
    """Execute with fallback logic"""
    try:
        result = await agent.agent_graph.execute(state)
        
        if not result.success:
            # Log failure for monitoring
            logger.error(f"Task failed: {result.final_message}")
            
            # Check if should retry
            if result.should_retry():
                logger.info("Retrying task...")
                return await execute_with_fallback(agent, state)
        
        return result
        
    except Exception as e:
        logger.exception(f"Task execution error: {e}")
        # Handle exception, maybe use fallback method
        raise
```

## Monitoring & Logging

Check logs:

```bash
tail -f logs/agent.log
tail -f logs/audit.log
```

Access metrics:

```python
from computer_agent.main import get_agent

agent = await get_agent()

# Get session stats
stats = await agent.session_manager.get_session_stats()
print(f"Active sessions: {stats['active_sessions']}")

# Check health
health = await agent.mcp_manager.health_check_all()
for server, is_healthy in health.items():
    print(f"{server}: {'OK' if is_healthy else 'FAILED'}")
```

## Deployment

### Docker Compose

```yaml
version: "3.8"

services:
  computer_agent:
    build: .
    ports:
      - "8000:8000"
    environment:
      GEMINI_API_KEY: ${GEMINI_API_KEY}
      APP_ENVIRONMENT: production
    volumes:
      - ./config:/app/config
      - ./logs:/app/logs
    depends_on:
      - redis
  
  redis:
    image: redis:latest
    ports:
      - "6379:6379"
```

### Kubernetes

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: computer-agent
spec:
  containers:
  - name: agent
    image: computer-agent:latest
    ports:
    - containerPort: 8000
    env:
    - name: GEMINI_API_KEY
      valueFrom:
        secretKeyRef:
          name: api-keys
          key: gemini
```

## Support & Documentation

- **Full Architecture**: See `ARCHITECTURE.md`
- **Quick Start**: See `QUICKSTART.md`
- **API Documentation**: Visit `/docs` when server is running

That's it! The agent integrates cleanly with your existing WorkflowEngine.
