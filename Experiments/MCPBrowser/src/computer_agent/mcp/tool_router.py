"""
Tool Router: Routes tool calls to appropriate MCP servers based on capability requirements.
Handles tool discovery, matching, and execution normalization.
"""

import logging
from typing import Any, Dict, List, Optional

from ..core.config import Settings
from ..core.exceptions import (
    CapabilityError,
    ToolExecutionError,
    ToolNotFoundError,
)
from .client_manager import MCPClientManager

logger = logging.getLogger(__name__)


class ToolDescriptor:
    """Describes a tool and its metadata"""

    def __init__(self, name: str, server: str, schema: Dict[str, Any]):
        self.name = name
        self.server = server
        self.schema = schema
        self.description = schema.get("description", "")
        self.input_schema = schema.get("input_schema", {})

    def to_dict(self) -> Dict[str, Any]:
        return {
            "name": self.name,
            "server": self.server,
            "description": self.description,
            "input_schema": self.input_schema,
        }


class ToolRouter:
    """Routes tool calls to appropriate MCP servers"""

    def __init__(self, mcp_manager: MCPClientManager, settings: Settings):
        self.mcp_manager = mcp_manager
        self.settings = settings
        self.tool_cache: Dict[str, ToolDescriptor] = {}
        self.capability_mapping = self._load_capability_mapping()

    def _load_capability_mapping(self) -> Dict[str, List[str]]:
        """Load capability to server mapping from config"""
        config = self.settings.mcp_servers_config.get("capability_mapping", {})
        return config

    async def discover_and_cache_tools(self) -> Dict[str, ToolDescriptor]:
        """Discover all tools from connected servers and cache them"""
        logger.info("Discovering and caching tools from MCP servers...")
        self.tool_cache.clear()

        all_tools = await self.mcp_manager.discover_all_tools()

        for server_name, tools in all_tools.items():
            for tool_name, tool_schema in tools.items():
                descriptor = ToolDescriptor(tool_name, server_name, tool_schema)
                self.tool_cache[tool_name] = descriptor
                logger.debug(f"Cached tool: {tool_name} (from {server_name})")

        logger.info(f"Cached {len(self.tool_cache)} tools total")
        return self.tool_cache

    def get_tools_for_capability(self, capability: str) -> List[ToolDescriptor]:
        """Get tools available for a specific capability"""
        matching_tools = []

        # Get servers that support this capability
        servers_for_capability = []
        for server_name, config in self.mcp_manager.server_configs.items():
            if capability in config.capabilities:
                servers_for_capability.append(server_name)

        # Find tools from those servers
        for tool_name, descriptor in self.tool_cache.items():
            if descriptor.server in servers_for_capability:
                matching_tools.append(descriptor)

        return matching_tools

    def get_tools_by_pattern(self, pattern: str) -> List[ToolDescriptor]:
        """Get tools matching a pattern (e.g., 'browser.*', 'desktop*')"""
        import fnmatch

        matching_tools = []
        for tool_name, descriptor in self.tool_cache.items():
            if fnmatch.fnmatch(tool_name, pattern):
                matching_tools.append(descriptor)

        return matching_tools

    def find_tool(self, tool_name: str) -> Optional[ToolDescriptor]:
        """Find a specific tool by name"""
        return self.tool_cache.get(tool_name)

    def find_tools_by_prefix(self, prefix: str) -> List[ToolDescriptor]:
        """Find all tools starting with a prefix"""
        return [d for d in self.tool_cache.values() if d.name.startswith(prefix)]

    def get_tools_for_task(self, task_description: str, capability_hints: Optional[List[str]] = None) -> List[ToolDescriptor]:
        """
        Get relevant tools for a task based on description and capability hints.
        This is a basic implementation - LLM can refine this selection.
        """
        tools = []

        # If capabilities are hinted, use them
        if capability_hints:
            for capability in capability_hints:
                tools.extend(self.get_tools_for_capability(capability))
        else:
            # Return all tools if no hints provided
            tools = list(self.tool_cache.values())

        # Deduplicate
        seen = set()
        unique_tools = []
        for tool in tools:
            if tool.name not in seen:
                unique_tools.append(tool)
                seen.add(tool.name)

        return unique_tools

    def format_tools_for_llm(self, tools: Optional[List[ToolDescriptor]] = None, max_tools: int = 50) -> str:
        """
        Format tools into a string suitable for LLM context.
        Includes tool names, descriptions, and schemas.
        """
        if tools is None:
            tools = list(self.tool_cache.values())

        # Limit number of tools
        if len(tools) > max_tools:
            logger.warning(f"Too many tools ({len(tools)}), limiting to {max_tools}")
            tools = tools[:max_tools]

        formatted = "Available Tools:\n"
        formatted += "=" * 60 + "\n\n"

        for tool in tools:
            formatted += f"Tool: {tool.name}\n"
            formatted += f"Server: {tool.server}\n"
            formatted += f"Description: {tool.description}\n"

            if tool.input_schema:
                formatted += f"Input Schema: {tool.input_schema}\n"

            formatted += "\n"

        return formatted

    async def execute_tool(
        self,
        tool_name: str,
        arguments: Dict[str, Any],
        require_approval: bool = False,
    ) -> Any:
        """Execute a tool on its server"""
        # Find the tool
        descriptor = self.find_tool(tool_name)
        if not descriptor:
            raise ToolNotFoundError(tool_name, list(self.tool_cache.keys()))

        logger.info(f"Executing tool: {tool_name} on server {descriptor.server}")
        logger.debug(f"Arguments: {arguments}")

        try:
            # Check approval if required
            if require_approval:
                logger.info(f"Tool requires approval: {tool_name}")
                # TODO: Implement approval workflow
                pass

            # Execute on the appropriate server
            result = await self.mcp_manager.call_tool(descriptor.server, tool_name, arguments)

            logger.info(f"Tool executed successfully: {tool_name}")
            return result

        except Exception as e:
            logger.error(f"Tool execution failed: {tool_name} - {e}")
            raise ToolExecutionError(tool_name, str(e))

    def validate_tool_arguments(self, tool_name: str, arguments: Dict[str, Any]) -> bool:
        """
        Validate tool arguments against schema.
        Returns True if valid, raises ValidationError otherwise.
        """
        descriptor = self.find_tool(tool_name)
        if not descriptor:
            raise ToolNotFoundError(tool_name)

        # Basic validation - can be extended with more sophisticated schema validation
        input_schema = descriptor.input_schema
        required_properties = input_schema.get("required", [])

        for required_prop in required_properties:
            if required_prop not in arguments:
                from ..core.exceptions import ValidationError

                raise ValidationError(f"Missing required argument: {required_prop}", field=required_prop)

        return True

    async def get_tool_schema(self, tool_name: str) -> Dict[str, Any]:
        """Get the schema for a specific tool"""
        descriptor = self.find_tool(tool_name)
        if not descriptor:
            raise ToolNotFoundError(tool_name)

        return descriptor.to_dict()

    async def list_available_tools(self, capability: Optional[str] = None) -> List[Dict[str, Any]]:
        """List all available tools, optionally filtered by capability"""
        if capability:
            tools = self.get_tools_for_capability(capability)
        else:
            tools = list(self.tool_cache.values())

        return [tool.to_dict() for tool in tools]

    def get_capability_requirements(self, tools: List[str]) -> List[str]:
        """Get required capabilities for a set of tools"""
        required_capabilities = set()

        for tool_name in tools:
            descriptor = self.find_tool(tool_name)
            if descriptor:
                # Infer capabilities from server
                server_config = self.mcp_manager.server_configs.get(descriptor.server)
                if server_config:
                    required_capabilities.update(server_config.capabilities)

        return list(required_capabilities)

    async def resolve_capability(self, capability: str) -> List[ToolDescriptor]:
        """
        Resolve a capability request to available tools.
        Uses both direct capability mapping and server capabilities.
        """
        tools = self.get_tools_for_capability(capability)

        if not tools:
            raise CapabilityError(capability, {"available_capabilities": list(self.get_all_capabilities())})

        return tools

    def get_all_capabilities(self) -> List[str]:
        """Get all capabilities across connected servers"""
        return list(self.mcp_manager.get_all_capabilities())
