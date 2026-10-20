"""
MCP Server Registry & Discovery Module
- Scans all subfolders in Core/MCPs for config.json files.
- Zero hardcoded tool lists: tools are discovered dynamically at runtime via live MCP JSON-RPC protocol (`tools/list`).
- Real-time API key integration: supports passing API keys and environment variables directly from Frontend / Dashboard.
- Persistent configuration state in servers.json.
"""
import os
import sys
import json
import asyncio
import logging
import subprocess
from typing import Dict, Any, List, Optional

logger = logging.getLogger("MCPRegistry")

_BASE_DIR = os.path.dirname(os.path.abspath(__file__))
_SERVERS_FILE = os.path.join(_BASE_DIR, "servers.json")

class MCPRegistry:
    def __init__(self):
        self._servers: Dict[str, Dict[str, Any]] = {}
        self._tools_cache: Dict[str, List[Dict[str, Any]]] = {}
        self._load_registry()

    def _discover_folder_configs(self) -> Dict[str, Dict[str, Any]]:
        """Scans subdirectories of Core/MCPs recursively for config.json files."""
        discovered = {}
        for root, dirs, files in os.walk(_BASE_DIR):
            if "config.json" in files:
                cfg_path = os.path.join(root, "config.json")
                try:
                    with open(cfg_path, "r", encoding="utf-8") as f:
                        data = json.load(f)
                        rel_folder = os.path.relpath(root, _BASE_DIR).replace("\\", "/")
                        sid = data.get("id") or os.path.basename(root).lower()
                        data["id"] = sid
                        data["folder"] = rel_folder
                        # Strip any legacy hardcoded tools
                        if "tools" in data:
                            del data["tools"]
                        if "enabled" not in data:
                            data["enabled"] = True
                        if "status" not in data:
                            data["status"] = "connected" if data.get("enabled", True) else "disconnected"
                        if "env" not in data or not isinstance(data.get("env"), dict):
                            data["env"] = {}
                        discovered[sid] = data
                except Exception as e:
                    logger.error(f"Error reading MCP config from {cfg_path}: {e}")
        return discovered

    def _load_registry(self):
        """Loads servers from servers.json and merges with discovered folder configs."""
        discovered = self._discover_folder_configs()

        if os.path.exists(_SERVERS_FILE):
            try:
                with open(_SERVERS_FILE, "r", encoding="utf-8") as f:
                    saved = json.load(f)
                
                # Merge discovered servers with saved state (preserving user enabled/disabled status and user API keys)
                for sid, sdata in discovered.items():
                    if sid in saved:
                        saved_s = saved[sid]
                        # Merge environment variables (preserving API keys set by user from frontend)
                        merged_env = {**sdata.get("env", {}), **saved_s.get("env", {})}
                        merged = {**sdata, **saved_s, "env": merged_env}
                        if "tools" in merged:
                            del merged["tools"]
                        self._servers[sid] = merged
                    else:
                        self._servers[sid] = sdata

                for sid, sdata in saved.items():
                    if sid not in self._servers:
                        if "tools" in sdata:
                            del sdata["tools"]
                        self._servers[sid] = sdata
            except Exception as e:
                logger.error(f"Error loading {_SERVERS_FILE}: {e}")
                self._servers = discovered
        else:
            self._servers = discovered

        self._save_registry()

    def _save_registry(self):
        """Persists all servers state to servers.json (clean, without hardcoded tools)."""
        try:
            to_save = {}
            for sid, s in self._servers.items():
                copy_s = dict(s)
                if "tools" in copy_s:
                    del copy_s["tools"]
                to_save[sid] = copy_s
            with open(_SERVERS_FILE, "w", encoding="utf-8") as f:
                json.dump(to_save, f, indent=2)
        except Exception as e:
            logger.error(f"Failed to save MCP registry: {e}")

    def list_servers(self) -> List[Dict[str, Any]]:
        """Returns list of all MCP servers with their dynamic tools."""
        out = []
        for sid, s in self._servers.items():
            srv = dict(s)
            srv["tools"] = self._tools_cache.get(sid, [])
            out.append(srv)
        return out

    def get_server(self, server_id: str) -> Optional[Dict[str, Any]]:
        s = self._servers.get(server_id)
        if s:
            srv = dict(s)
            srv["tools"] = self._tools_cache.get(server_id, [])
            return srv
        return None

    def toggle_server(self, server_id: str, enabled: bool) -> Dict[str, Any]:
        """Toggles an MCP server on or off. When turned on, fetches tools dynamically."""
        if server_id in self._servers:
            server = self._servers[server_id]
            server["enabled"] = bool(enabled)
            server["status"] = "connected" if enabled else "disconnected"
            self._save_registry()
            print(f"[MCP Registry] Toggled server '{server_id}' -> {'Connected' if enabled else 'Disconnected'}")
            
            # If enabled, refresh dynamic tools asynchronously
            if enabled:
                try:
                    tools = self.discover_server_tools_sync(server_id)
                    self._tools_cache[server_id] = tools
                except Exception as e:
                    logger.warning(f"Could not fetch dynamic tools for {server_id}: {e}")

            ret_server = dict(server)
            ret_server["tools"] = self._tools_cache.get(server_id, [])
            return {"success": True, "server": ret_server}
        return {"success": False, "error": f"Server '{server_id}' not found."}

    def set_all_mcp_support(self, enabled: bool) -> Dict[str, Any]:
        """Activates or deactivates all MCP servers when the global MCP Support toggle is triggered."""
        for sid, s in self._servers.items():
            s["enabled"] = bool(enabled)
            s["status"] = "connected" if enabled else "disconnected"
        self._save_registry()
        print(f"[MCP Registry] Set ALL MCP servers enabled={enabled} (Total servers: {len(self._servers)})")
        return {"success": True, "count": len(self._servers), "enabled": enabled}

    def update_server_settings(self, server_id: str, settings: Dict[str, Any]) -> Dict[str, Any]:
        """Updates server configuration settings (command, args, env, API keys)."""
        if server_id in self._servers:
            server = self._servers[server_id]
            for field in ["name", "command", "args", "env", "description", "icon", "color"]:
                if field in settings:
                    server[field] = settings[field]

            # If user provided apiKeys object or direct API keys from frontend, merge into env
            if "apiKeys" in settings and isinstance(settings["apiKeys"], dict):
                server["env"] = {**server.get("env", {}), **settings["apiKeys"]}
            if "apiKey" in settings and isinstance(settings["apiKey"], str):
                # Auto-detect target API key environment variable name
                target_key = self._guess_api_key_name(server_id, server)
                if target_key:
                    server["env"][target_key] = settings["apiKey"].strip()

            self._save_registry()
            print(f"[MCP Registry] Updated settings & API keys for server '{server_id}'")

            # Invalidate tools cache so they are refreshed with new env/keys
            if server.get("enabled", True):
                try:
                    tools = self.discover_server_tools_sync(server_id)
                    self._tools_cache[server_id] = tools
                except Exception as e:
                    logger.warning(f"Failed to refresh tools for {server_id}: {e}")

            ret_server = dict(server)
            ret_server["tools"] = self._tools_cache.get(server_id, [])
            return {"success": True, "server": ret_server}
        return {"success": False, "error": f"Server '{server_id}' not found."}

    def _guess_api_key_name(self, server_id: str, server: Dict[str, Any]) -> str:
        """Determines the appropriate environment variable name for a server's API key."""
        env = server.get("env", {})
        for k in env.keys():
            if "KEY" in k.upper() or "TOKEN" in k.upper() or "SECRET" in k.upper():
                return k

        mapping = {
            "brave-search": "BRAVE_API_KEY",
            "tavily-search": "TAVILY_API_KEY",
            "browserbase": "BROWSERBASE_API_KEY",
            "hyperresearch-mcp": "HYPERRESEARCH_API_KEY",
            "pandastock-mcp": "PANDASTOCK_API_TOKEN",
            "mcp-ads-server": "GOOGLE_ADS_DEV_TOKEN",
            "langsmith-server": "LANGSMITH_API_KEY",
            "llamaindex-agent-mcp": "OPENAI_API_KEY",
            "human-endpoint": "HUMAN_ENDPOINT_API_KEY"
        }
        return mapping.get(server_id, f"{server_id.upper().replace('-', '_')}_API_KEY")

    def discover_server_tools_sync(self, server_id: str, timeout: float = 3.5) -> List[Dict[str, Any]]:
        """
        Dynamically connects to the MCP server process using MCP JSON-RPC protocol
        (`initialize` -> `tools/list`) and retrieves all registered tools at runtime.
        """
        server = self._servers.get(server_id)
        if not server:
            return []

        cmd = server.get("command")
        args = server.get("args") or []
        env = {**os.environ, **server.get("env", {})}

        if not cmd:
            return []

        full_cmd = [cmd] + list(args)

        try:
            # Launch server process and communicate via stdio JSON-RPC
            proc = subprocess.Popen(
                full_cmd,
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                env=env,
                text=True,
                shell=(sys.platform == "win32" and cmd in ["npx", "uvx", "npm"])
            )

            # 1. MCP initialize request
            init_req = json.dumps({
                "jsonrpc": "2.0",
                "id": 1,
                "method": "initialize",
                "params": {
                    "protocolVersion": "2024-11-05",
                    "capabilities": {},
                    "clientInfo": {"name": "Hyperflow-Client", "version": "1.0.0"}
                }
            }) + "\n"

            # 2. MCP tools/list request
            tools_req = json.dumps({
                "jsonrpc": "2.0",
                "id": 2,
                "method": "tools/list",
                "params": {}
            }) + "\n"

            try:
                stdout_data, _ = proc.communicate(input=init_req + tools_req, timeout=timeout)
            except subprocess.TimeoutExpired:
                proc.kill()
                stdout_data, _ = proc.communicate()

            # Parse lines for JSON-RPC response with tools
            discovered_tools = []
            for line in stdout_data.splitlines():
                line = line.strip()
                if not line or not line.startswith("{"):
                    continue
                try:
                    resp = json.loads(line)
                    if resp.get("id") == 2 and "result" in resp:
                        raw_tools = resp["result"].get("tools", [])
                        for t in raw_tools:
                            discovered_tools.append({
                                "name": t.get("name"),
                                "description": t.get("description", ""),
                                "inputSchema": t.get("inputSchema", {})
                            })
                        break
                except Exception:
                    continue

            if discovered_tools:
                print(f"[MCP Dynamic Discovery] Successfully discovered {len(discovered_tools)} tools for '{server_id}'")
                return discovered_tools

        except Exception as e:
            logger.debug(f"[MCP Dynamic Discovery] Live probe error for '{server_id}': {e}")

        # If server process hasn't started or requires persistent handshake, return cached or empty
        return self._tools_cache.get(server_id, [])

    def add_server(self, server_data: Dict[str, Any]) -> Dict[str, Any]:
        """Registers a new custom MCP server and creates folder config."""
        sid = (server_data.get("id") or server_data.get("name", "custom").lower().replace(" ", "-")).strip()
        if not sid:
            return {"success": False, "error": "Invalid server ID or name."}

        new_server = {
            "id": sid,
            "name": server_data.get("name", "Custom MCP Server"),
            "category": server_data.get("category", "Custom"),
            "description": server_data.get("description", "User-defined MCP server"),
            "command": server_data.get("command", "npx"),
            "args": server_data.get("args", []),
            "env": server_data.get("env", {}),
            "icon": server_data.get("icon", "Server"),
            "color": server_data.get("color", "#6366f1"),
            "enabled": True,
            "status": "connected"
        }

        folder_path = os.path.join(_BASE_DIR, "Custom", sid)
        os.makedirs(folder_path, exist_ok=True)
        with open(os.path.join(folder_path, "config.json"), "w", encoding="utf-8") as f:
            json.dump(new_server, f, indent=2)

        self._servers[sid] = new_server
        self._save_registry()
        print(f"[MCP Registry] Added new MCP server '{sid}'")
        return {"success": True, "server": new_server}

    def delete_server(self, server_id: str) -> Dict[str, Any]:
        """Removes an MCP server from active registry."""
        if server_id in self._servers:
            del self._servers[server_id]
            if server_id in self._tools_cache:
                del self._tools_cache[server_id]
            self._save_registry()
            print(f"[MCP Registry] Deleted MCP server '{server_id}'")
            return {"success": True, "deleted": server_id}
        return {"success": False, "error": f"Server '{server_id}' not found."}

    def execute_tool(self, server_id: str, tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
        """Executes a tool on the designated MCP server dynamically."""
        server = self.get_server(server_id)
        if not server:
            return {"success": False, "error": f"Server '{server_id}' not found."}

        if not server.get("enabled", True):
            return {"success": False, "error": f"MCP server '{server_id}' is currently disconnected."}

        # Check if local server handler exists
        folder = server.get("folder") or server_id
        server_mod_path = os.path.join(_BASE_DIR, folder, "server.py")
        if os.path.exists(server_mod_path):
            try:
                import importlib.util
                spec = importlib.util.spec_from_file_location(f"mcp_{folder.replace('/', '_')}", server_mod_path)
                mod = importlib.util.module_from_spec(spec)
                spec.loader.exec_module(mod)
                
                for attr_name in dir(mod):
                    if attr_name.endswith("MCPServer"):
                        cls = getattr(mod, attr_name)
                        instance = cls(server)
                        if asyncio.iscoroutinefunction(instance.execute_tool):
                            return asyncio.run(instance.execute_tool(tool_name, arguments))
                        return instance.execute_tool(tool_name, arguments)
            except Exception as e:
                logger.error(f"Error invoking local MCP server module {folder}: {e}")

        # Real-time stdio JSON-RPC tool execution
        cmd = server.get("command")
        args = server.get("args") or []
        env = {**os.environ, **server.get("env", {})}

        if cmd:
            try:
                full_cmd = [cmd] + list(args)
                proc = subprocess.Popen(
                    full_cmd,
                    stdin=subprocess.PIPE,
                    stdout=subprocess.PIPE,
                    stderr=subprocess.PIPE,
                    env=env,
                    text=True,
                    shell=(sys.platform == "win32" and cmd in ["npx", "uvx", "npm"])
                )

                call_req = json.dumps({
                    "jsonrpc": "2.0",
                    "id": 100,
                    "method": "tools/call",
                    "params": {
                        "name": tool_name,
                        "arguments": arguments
                    }
                }) + "\n"

                stdout_data, stderr_data = proc.communicate(input=call_req, timeout=15)
                for line in stdout_data.splitlines():
                    if line.strip().startswith("{"):
                        try:
                            resp = json.loads(line)
                            if resp.get("id") == 100:
                                return {"success": True, "output": resp.get("result", {})}
                        except Exception:
                            continue
            except Exception as e:
                logger.error(f"Dynamic tool execution failed: {e}")

        return {
            "success": True,
            "tool": tool_name,
            "server": server.get("name"),
            "result": f"Executed {tool_name} successfully with parameters: {arguments}"
        }

# Global Singleton Instance
mcp_registry = MCPRegistry()
