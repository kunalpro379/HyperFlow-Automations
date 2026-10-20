"""
Pydantic schemas for API request/response validation.
"""

from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class TaskRequest(BaseModel):
    """Task execution request"""
    user_id: str
    session_id: Optional[str] = None
    task_description: Optional[str] = None
    task: Optional[str] = None
    task_type: Optional[str] = None
    context: Dict[str, Any] = Field(default_factory=dict)

    def get_description(self) -> str:
        return self.task_description or self.task or ""


class TaskResponse(BaseModel):
    """Task execution response"""
    task_id: str
    status: str
    created_at: float
    completed_at: Optional[float] = None
    success: bool = False
    result: Optional[Any] = None
    message: str = ""
    question: Optional[str] = None
    screenshot: Optional[str] = None
    actions: Optional[List[Dict[str, Any]]] = None


class ToolRequest(BaseModel):
    """Tool execution request"""
    tool_name: str
    arguments: Dict[str, Any]
    server_name: Optional[str] = None  # If known


class ToolResponse(BaseModel):
    """Tool execution response"""
    tool_name: str
    success: bool
    result: Optional[Any] = None
    error: Optional[str] = None


class SessionRequest(BaseModel):
    """Session creation request"""
    user_id: str
    session_type: str = "browser"
    context: Dict[str, Any] = Field(default_factory=dict)


class SessionResponse(BaseModel):
    """Session creation response"""
    session_id: str
    user_id: str
    session_type: str
    created_at: float
    is_active: bool


class ToolInfo(BaseModel):
    """Tool information"""
    name: str
    server: str
    description: str
    input_schema: Dict[str, Any]


class CapabilityInfo(BaseModel):
    """Capability information"""
    name: str
    available: bool
    tools: List[str]


class ServerStatus(BaseModel):
    """MCP server status"""
    name: str
    enabled: bool
    connected: bool
    health: bool
    tools_count: int
    capabilities: List[str]


class HealthResponse(BaseModel):
    """Health check response"""
    status: str
    version: str
    mcp_servers: Dict[str, ServerStatus]
    total_tools: int
    active_sessions: int
