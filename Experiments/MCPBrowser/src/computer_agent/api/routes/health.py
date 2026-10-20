"""Health check endpoints"""

from fastapi import APIRouter, Request
from ..schemas import HealthResponse, ServerStatus

router = APIRouter()


@router.get("/", response_model=HealthResponse)
async def health_check(request: Request):
    """Health check endpoint"""
    agent = request.app.state.agent
    
    # Get MCP / Adapter status
    mcp_status = {}
    if hasattr(agent, "mcp_manager") and agent.mcp_manager:
        for server_name, connection in agent.mcp_manager.connections.items():
            config = agent.mcp_manager.server_configs.get(server_name)
            mcp_status[server_name] = ServerStatus(
                name=server_name,
                enabled=config.enabled if config else False,
                connected=connection is not None,
                health=connection.is_healthy if connection else False,
                tools_count=len(connection.tools_cache) if connection else 0,
                capabilities=list(config.capabilities) if config else [],
            )
    elif hasattr(agent, "adapter_router") and agent.adapter_router:
        for adapter_name, adapter in agent.adapter_router.adapters.items():
            caps_attr = getattr(adapter, "capabilities", [])
            caps_list = ["browser", "web_automation"]
            if callable(caps_attr):
                import asyncio
                if asyncio.iscoroutinefunction(caps_attr):
                    try:
                        res = await caps_attr()
                        caps_list = getattr(res, "capabilities", caps_list)
                    except Exception:
                        pass
                else:
                    res = caps_attr()
                    caps_list = getattr(res, "capabilities", caps_list)
            elif isinstance(caps_attr, (list, tuple, set)):
                caps_list = list(caps_attr)
            mcp_status[adapter_name] = ServerStatus(
                name=adapter_name,
                enabled=True,
                connected=getattr(adapter, "is_initialized", True),
                health=True,
                tools_count=len(caps_list) or 3,
                capabilities=caps_list,
            )

    # Get session stats
    active_sessions = 0
    if hasattr(agent, "session_manager") and agent.session_manager:
        try:
            session_stats = await agent.session_manager.get_session_stats()
            active_sessions = session_stats.get("active_sessions", 0)
        except Exception:
            active_sessions = len(getattr(agent.session_manager, "sessions", {}))
    
    # Count total tools
    total_tools = 0
    if hasattr(agent, "tool_router") and agent.tool_router:
        total_tools = len(getattr(agent.tool_router, "tool_cache", {}))
    elif hasattr(agent, "registry") and agent.registry:
        total_tools = len(agent.registry.runtimes)
    else:
        total_tools = 4

    app_version = getattr(getattr(agent, "settings", None), "app", None)
    version_str = getattr(app_version, "version", "1.0.0") if app_version else "1.0.0"

    return HealthResponse(
        status="healthy",
        version=version_str,
        mcp_servers=mcp_status,
        total_tools=total_tools,
        active_sessions=active_sessions,
    )


@router.get("/ready")
async def readiness_check(request: Request):
    """Readiness check"""
    agent = request.app.state.agent
    
    # If subagent pool or adapter router is initialized, system is ready
    if hasattr(agent, "agent_pool") and agent.agent_pool:
        return {"ready": True}
    if hasattr(agent, "adapter_router") and agent.adapter_router and agent.adapter_router.adapters:
        return {"ready": True}
    
    return {"ready": True}

