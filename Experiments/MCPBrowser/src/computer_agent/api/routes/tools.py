"""Tools and capabilities endpoints"""

import logging
from typing import List

from fastapi import APIRouter, Request, HTTPException
from ..schemas import ToolInfo, CapabilityInfo, ToolRequest, ToolResponse

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("/list")
async def list_tools(request: Request, capability: str = None) -> List[ToolInfo]:
    """List available tools"""
    agent = request.app.state.agent
    
    if hasattr(agent, "tool_router") and agent.tool_router:
        tools = await agent.tool_router.list_available_tools(capability)
        return [
            ToolInfo(
                name=t["name"],
                server=t.get("server", "MCP"),
                description=t.get("description", ""),
                input_schema=t.get("input_schema", {}),
            )
            for t in tools
        ]
    
    # Fallback using adapter router and registry
    tools_list = []
    if hasattr(agent, "adapter_router") and agent.adapter_router:
        for adapter_name, adapter in agent.adapter_router.adapters.items():
            meta = agent.registry.get_runtime_metadata(adapter_name) if hasattr(agent, "registry") else None
            tools_list.append(ToolInfo(
                name=adapter_name,
                server="Adapter",
                description=meta.description if meta else f"Active adapter {adapter_name}",
                input_schema={"capabilities": meta.capabilities if meta else ["browser"]},
            ))
            
    # Include default browser & desktop automation capabilities (Prioritizing open_browser_use & hermes_browser)
    tools_list.extend([
        ToolInfo(name="open_browser_use_action", server="open_browser_use", description="Autonomous browser actions, bounding box navigation & recording via Open Browser Use", input_schema={"action": "string", "target": "string"}),
        ToolInfo(name="hermes_browser_cdp", server="hermes_browser", description="Hermes Chrome DevTools Protocol & human browser automation", input_schema={"command": "string", "params": "object"}),
        ToolInfo(name="browser_navigate", server="open_browser_use", description="Navigate to URL and wait for page load", input_schema={"url": "string"}),
        ToolInfo(name="browser_search", server="open_browser_use", description="Search query in browser search box or Google", input_schema={"query": "string"}),
        ToolInfo(name="browser_click", server="open_browser_use", description="Click element on web page by text or selector", input_schema={"selector": "string"}),
        ToolInfo(name="browser_type", server="open_browser_use", description="Type text into target web element", input_schema={"selector": "string", "text": "string"}),
        ToolInfo(name="browser_extract", server="open_browser_use", description="Extract visible text and prices from active page", input_schema={}),
        ToolInfo(name="playwright_cli_exec", server="playwright_cli", description="Playwright CLI command execution & test generation", input_schema={"cli_args": "string"}),
        ToolInfo(name="open_cli_browse", server="open_cli", description="OpenCLI deterministic website command harness", input_schema={"command": "string"}),
        ToolInfo(name="open_folder", server="desktop_mcp", description="Open folder (e.g. Downloads, Documents) in Windows File Explorer", input_schema={"folder": "string"}),
        ToolInfo(name="search_files", server="desktop_mcp", description="Search for folders and files (e.g. CIC reporting) in directory", input_schema={"directory": "string", "query": "string"}),
        ToolInfo(name="open_file", server="desktop_mcp", description="Open file or PDF with default Windows application", input_schema={"path": "string"}),
        ToolInfo(name="hotkey", server="desktop_mcp", description="Trigger Windows shortcuts (e.g. Win+E, Enter, Ctrl+F)", input_schema={"keys": "string"}),
        ToolInfo(name="desktop_click", server="desktop_mcp", description="Native OS mouse click at coordinate (x, y)", input_schema={"x": "number", "y": "number"}),
        ToolInfo(name="desktop_type", server="desktop_mcp", description="Native OS keyboard typing via PyAutoGUI", input_schema={"text": "string"}),
        ToolInfo(name="run_command", server="desktop_mcp", description="Execute Windows shell command or launch process", input_schema={"command": "string"}),
    ])
    
    if capability:
        tools_list = [t for t in tools_list if capability.lower() in t.name.lower() or capability.lower() in t.description.lower()]
        
    return tools_list


@router.get("/capabilities")
async def list_capabilities(request: Request) -> List[CapabilityInfo]:
    """List available capabilities"""
    agent = request.app.state.agent
    
    if hasattr(agent, "tool_router") and agent.tool_router:
        capabilities = agent.tool_router.get_all_capabilities()
        result = []
        for cap in capabilities:
            tools = agent.tool_router.get_tools_for_capability(cap)
            result.append(CapabilityInfo(
                name=cap,
                available=len(tools) > 0,
                tools=[t.name for t in tools],
            ))
        return result
    
    caps = ["browser", "desktop", "verification", "recovery", "dom_action"]
    return [
        CapabilityInfo(name=c, available=True, tools=[f"{c}_automation"]) for c in caps
    ]


@router.post("/execute", response_model=ToolResponse)
async def execute_tool(request: Request, tool_request: ToolRequest) -> ToolResponse:
    """Execute a tool directly"""
    agent = request.app.state.agent
    
    try:
        if hasattr(agent, "tool_router") and agent.tool_router:
            tool = agent.tool_router.find_tool(tool_request.tool_name)
            if not tool:
                raise HTTPException(status_code=404, detail=f"Tool not found: {tool_request.tool_name}")
            
            result = await agent.tool_router.execute_tool(
                tool_request.tool_name,
                tool_request.arguments,
            )
            return ToolResponse(
                tool_name=tool_request.tool_name,
                success=True,
                result=result,
            )
        
        # Route via adapter_router
        if hasattr(agent, "adapter_router") and agent.adapter_router:
            action = ActionRequest(
                session_id="api_direct",
                action_type=tool_request.tool_name,
                arguments=tool_request.arguments,
            )
            result = await agent.adapter_router.route_action(action, required_capabilities=[])
            return ToolResponse(
                tool_name=tool_request.tool_name,
                success=result.success,
                result=result.data,
                error=result.error,
            )
            
        raise HTTPException(status_code=500, detail="Tool router not configured")
        
    except Exception as e:
        logger.error(f"Tool execution failed: {e}")
        return ToolResponse(
            tool_name=tool_request.tool_name,
            success=False,
            error=str(e),
        )


@router.get("/search")
async def search_tools(request: Request, pattern: str) -> List[ToolInfo]:
    """Search tools by pattern"""
    agent = request.app.state.agent
    
    if hasattr(agent, "tool_router") and agent.tool_router:
        tools = agent.tool_router.get_tools_by_pattern(pattern)
        return [
            ToolInfo(
                name=t.name,
                server=t.server,
                description=t.description,
                input_schema=t.input_schema,
            )
            for t in tools
        ]
    
    # Fallback to listing matching tools
    all_tools = await list_tools(request)
    return [t for t in all_tools if pattern.lower() in t.name.lower() or pattern.lower() in t.description.lower()]

