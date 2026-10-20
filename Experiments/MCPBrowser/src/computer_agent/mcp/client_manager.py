"""
MCP Client Manager: Handles dynamic connection to configured MCP servers.
No hardcoding of server commands - all configuration comes from YAML.
"""

import asyncio
import json
import logging
import subprocess
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Set

from mcp import ClientSession, StdioClientTransport

from ..core.config import Settings
from ..core.exceptions import MCPError, ToolDiscoveryError

logger = logging.getLogger(__name__)


class MCPServerConfig:
    """Represents a single MCP server configuration"""

    def __init__(self, name: str, config: Dict[str, Any]):
        self.name = name
        self.enabled = config.get("enabled", False)
        self.config = config

    @property
    def transport_type(self) -> str:
        return self.config.get("transport", "stdio")

    @property
    def command(self) -> str:
        return self.config.get("command", "")

    @property
    def args(self) -> List[str]:
        return self.config.get("args", [])

    @property
    def env(self) -> Dict[str, str]:
        """Get environment variables for this server"""
        env_config = self.config.get("env", {})
        # Merge with parent environment
        import os
        merged_env = os.environ.copy()
        merged_env.update(env_config)
        return merged_env

    @property
    def timeout_seconds(self) -> int:
        return self.config.get("timeout_seconds", 30)

    @property
    def retry_attempts(self) -> int:
        return self.config.get("retry_attempts", 3)

    @property
    def capabilities(self) -> Set[str]:
        """Server capabilities"""
        return set(self.config.get("capabilities", []))

    def build_command(self) -> List[str]:
        """Build full command with arguments"""
        return [self.command] + self.args


class MCPClientConnection:
    """Manages a single MCP client connection"""

    def __init__(self, server_config: MCPServerConfig):
        self.server_config = server_config
        self.session: Optional[ClientSession] = None
        self.transport: Optional[StdioClientTransport] = None
        self.process: Optional[subprocess.Popen] = None
        self.tools_cache: Dict[str, Any] = {}
        self.tools_cache_time: float = 0
        self.cache_ttl: int = 60  # 1 minute
        self.last_health_check: float = 0
        self.is_healthy: bool = False

    async def connect(self) -> bool:
        """Establish connection to MCP server"""
        try:
            if self.session and self.transport:
                return True  # Already connected

            logger.info(f"Connecting to MCP server: {self.server_config.name}")

            # Build and start the process
            command = self.server_config.build_command()
            logger.debug(f"Command: {' '.join(command)}")

            self.process = subprocess.Popen(
                command,
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                env=self.server_config.env,
            )

            # Create stdio transport
            if self.process.stdin is None or self.process.stdout is None:
                raise MCPError(f"Failed to create pipes for {self.server_config.name}")

            self.transport = StdioClientTransport(
                self.process.stdin,
                self.process.stdout,
            )

            # Create session
            self.session = ClientSession(self.transport)
            await self.session.initialize()

            self.is_healthy = True
            self.last_health_check = time.time()
            logger.info(f"Successfully connected to {self.server_config.name}")
            return True

        except Exception as e:
            logger.error(f"Failed to connect to {self.server_config.name}: {e}")
            await self.disconnect()
            raise MCPError(f"Connection failed: {self.server_config.name}", {"error": str(e)})

    async def disconnect(self) -> None:
        """Close MCP connection"""
        try:
            if self.session:
                await self.session.close()
                self.session = None

            if self.transport:
                self.transport = None

            if self.process:
                try:
                    self.process.terminate()
                    self.process.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    self.process.kill()
                self.process = None

            logger.info(f"Disconnected from {self.server_config.name}")
        except Exception as e:
            logger.error(f"Error disconnecting from {self.server_config.name}: {e}")

    async def discover_tools(self, force_refresh: bool = False) -> Dict[str, Any]:
        """Discover available tools from server"""
        try:
            if not self.session:
                raise MCPError(f"Not connected to {self.server_config.name}")

            # Check cache
            if not force_refresh and self.tools_cache:
                if time.time() - self.tools_cache_time < self.cache_ttl:
                    return self.tools_cache

            logger.debug(f"Discovering tools from {self.server_config.name}")

            # List available tools
            tools_result = await self.session.list_tools()
            tools_dict = {}

            if hasattr(tools_result, "tools"):
                for tool in tools_result.tools:
                    tools_dict[tool.name] = {
                        "name": tool.name,
                        "description": tool.description or "",
                        "input_schema": tool.inputSchema if hasattr(tool, "inputSchema") else {},
                    }

            self.tools_cache = tools_dict
            self.tools_cache_time = time.time()
            logger.info(f"Discovered {len(tools_dict)} tools from {self.server_config.name}")
            return tools_dict

        except Exception as e:
            logger.error(f"Tool discovery failed for {self.server_config.name}: {e}")
            raise ToolDiscoveryError(self.server_config.name, {"error": str(e)})

    async def call_tool(self, tool_name: str, arguments: Dict[str, Any]) -> Any:
        """Execute a tool"""
        try:
            if not self.session:
                raise MCPError(f"Not connected to {self.server_config.name}")

            logger.debug(f"Calling tool {tool_name} on {self.server_config.name}")
            result = await self.session.call_tool(tool_name, arguments)
            return result

        except Exception as e:
            logger.error(f"Tool execution failed: {tool_name} - {e}")
            raise

    async def health_check(self) -> bool:
        """Check server health"""
        try:
            if not self.session:
                self.is_healthy = False
                return False

            # Try to list tools as a health check
            await self.session.list_tools()
            self.is_healthy = True
            self.last_health_check = time.time()
            return True

        except Exception as e:
            logger.warning(f"Health check failed for {self.server_config.name}: {e}")
            self.is_healthy = False
            return False


class MCPClientManager:
    """Manages all MCP client connections"""

    def __init__(self, settings: Settings):
        self.settings = settings
        self.connections: Dict[str, MCPClientConnection] = {}
        self.server_configs: Dict[str, MCPServerConfig] = {}
        self._load_server_configs()

    def _load_server_configs(self) -> None:
        """Load server configurations from settings"""
        mcp_config = self.settings.mcp_servers_config
        servers = mcp_config.get("servers", {})

        for server_name, config in servers.items():
            server_config = MCPServerConfig(server_name, config)
            self.server_configs[server_name] = server_config

    async def connect_enabled_servers(self) -> None:
        """Connect to all enabled MCP servers"""
        for server_name, config in self.server_configs.items():
            if config.enabled:
                try:
                    connection = MCPClientConnection(config)
                    await connection.connect()
                    self.connections[server_name] = connection
                except Exception as e:
                    logger.error(f"Failed to connect to {server_name}: {e}")

    async def disconnect_all(self) -> None:
        """Disconnect from all servers"""
        for server_name, connection in self.connections.items():
            try:
                await connection.disconnect()
            except Exception as e:
                logger.error(f"Error disconnecting {server_name}: {e}")
        self.connections.clear()

    async def discover_all_tools(self) -> Dict[str, Dict[str, Any]]:
        """Discover tools from all connected servers"""
        all_tools = {}

        for server_name, connection in self.connections.items():
            try:
                tools = await connection.discover_tools()
                all_tools[server_name] = tools
            except Exception as e:
                logger.error(f"Failed to discover tools from {server_name}: {e}")

        return all_tools

    async def get_tools_for_capability(self, capability: str) -> Dict[str, List[str]]:
        """Get tools grouped by server for a specific capability"""
        result = {}

        for server_name, config in self.server_configs.items():
            if not config.enabled:
                continue

            if capability not in config.capabilities:
                continue

            if server_name not in self.connections:
                continue

            try:
                connection = self.connections[server_name]
                tools = await connection.discover_tools()
                tool_names = list(tools.keys())
                result[server_name] = tool_names
            except Exception as e:
                logger.error(f"Failed to get tools for {capability} from {server_name}: {e}")

        return result

    async def call_tool(self, server_name: str, tool_name: str, arguments: Dict[str, Any]) -> Any:
        """Call a tool on a specific server"""
        if server_name not in self.connections:
            raise MCPError(f"Server not connected: {server_name}")

        connection = self.connections[server_name]
        return await connection.call_tool(tool_name, arguments)

    async def find_tool(self, tool_name: str) -> Optional[tuple[str, Any]]:
        """Find which server has a tool"""
        all_tools = await self.discover_all_tools()

        for server_name, tools in all_tools.items():
            if tool_name in tools:
                return (server_name, tools[tool_name])

        return None

    async def health_check_all(self) -> Dict[str, bool]:
        """Health check all connected servers"""
        results = {}

        for server_name, connection in self.connections.items():
            results[server_name] = await connection.health_check()

        return results

    def get_server_capabilities(self, server_name: str) -> Set[str]:
        """Get capabilities for a server"""
        if server_name not in self.server_configs:
            return set()
        return self.server_configs[server_name].capabilities

    def get_all_capabilities(self) -> Set[str]:
        """Get all capabilities across all connected servers"""
        capabilities = set()
        for server_name, connection in self.connections.items():
            config = self.server_configs.get(server_name)
            if config:
                capabilities.update(config.capabilities)
        return capabilities
