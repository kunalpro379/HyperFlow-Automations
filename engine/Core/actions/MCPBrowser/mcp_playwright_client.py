import asyncio
import json
import os
from typing import Optional, Dict, Any, List

class MCPPlaywrightClient:
    def __init__(self, headless: bool = False):
        self.server_process = None
        self.headless = headless
        self._request_id = 0
        
    async def start(self):
        """Start the Playwright MCP Server via @modelcontextprotocol/server-puppeteer."""
        mode_str = "Headless" if self.headless else "Visible (Headed)"
        print(f"Starting Playwright MCP Server (invisible-playwright-mcp) in {mode_str} mode...")
        
        # Auto-detect real Chrome or Edge executable on Windows so visible headed window always pops up
        chrome_candidates = [
            os.path.expandvars(r"%PROGRAMFILES%\Google\Chrome\Application\chrome.exe"),
            os.path.expandvars(r"%PROGRAMFILES(X86)%\Google\Chrome\Application\chrome.exe"),
            os.path.expandvars(r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"),
            os.path.expandvars(r"%PROGRAMFILES(X86)%\Microsoft\Edge\Application\msedge.exe"),
            os.path.expandvars(r"%PROGRAMFILES%\Microsoft\Edge\Application\msedge.exe")
        ]
        found_browser = None
        for p in chrome_candidates:
            if os.path.exists(p):
                found_browser = p
                break

        self.found_browser = found_browser
        env = dict(os.environ)
        env["ALLOW_DANGEROUS"] = "true"
        if found_browser:
            env["PUPPETEER_EXECUTABLE_PATH"] = found_browser
            print(f"[MCP Browser] Using system browser: {found_browser}")

        # Configure puppeteer launch options for headless or visible mode
        launch_opts = {
            "headless": bool(self.headless),
            "defaultViewport": None,
            "args": [
                "--no-sandbox",
                "--start-maximized",
                "--window-size=1920,1080",
                "--disable-dev-shm-usage"
            ]
        }
        if found_browser:
            launch_opts["executablePath"] = found_browser

        env["PUPPETEER_LAUNCH_OPTIONS"] = json.dumps(launch_opts)
        env["PUPPETEER_HEADLESS"] = "true" if self.headless else "false"
        env["HEADLESS"] = "true" if self.headless else "false"
        
        # Ensure npx is used on windows with .cmd
        npx_cmd = "npx.cmd" if os.name == "nt" else "npx"
        
        self.server_process = await asyncio.create_subprocess_exec(
            npx_cmd, "-y", "@modelcontextprotocol/server-puppeteer",
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
            limit=10 * 1024 * 1024,
            env=env
        )
        
        # Give process a moment to initialize
        await asyncio.sleep(0.5)
        
        # Send MCP initialize handshake
        init_req = {
            "protocolVersion": "2024-11-05",
            "capabilities": {},
            "clientInfo": {
                "name": "workflow-engine",
                "version": "1.0.0"
            }
        }
        await self._send_request("request", "initialize", init_req)
        await self._send_request("notification", "notifications/initialized")
        
        print(f"Playwright MCP Server started and initialized ({mode_str}).")

    async def _send_request(self, request_type: str, method: str, params: Optional[Dict] = None) -> Dict:
        if not self.server_process:
            raise RuntimeError("Server not started")
            
        self._request_id += 1
        req_id = self._request_id
        
        request = {
            "jsonrpc": "2.0",
            "method": method,
            "params": params or {}
        }
        
        if request_type == "request":
            request["id"] = req_id
            
        req_str = json.dumps(request) + "\n"
        self.server_process.stdin.write(req_str.encode("utf-8"))
        await self.server_process.stdin.drain()
        
        if request_type == "notification":
            return {}
            
        while True:
            response_line = await self.server_process.stdout.readline()
            if not response_line:
                break
            line_str = response_line.decode("utf-8", errors="ignore").strip()
            if not line_str:
                continue
            try:
                data = json.loads(line_str)
                if isinstance(data, dict):
                    if data.get("id") == req_id or "result" in data or "error" in data:
                        return data
            except Exception:
                continue
        return {}

    async def list_tools(self) -> List[Dict]:
        """List tools provided by the Playwright MCP server."""
        response = await self._send_request("request", "tools/list")
        return response.get("result", {}).get("tools", [])

    async def call_tool(self, name: str, arguments: Dict[str, Any]) -> Any:
        """Call a specific tool on the MCP server."""
        args_to_send = dict(arguments or {})
        if name == "puppeteer_navigate":
            launch_opts = {
                "headless": bool(self.headless),
                "defaultViewport": None,
                "args": [
                    "--no-sandbox",
                    "--start-maximized",
                    "--window-size=1920,1080",
                    "--disable-dev-shm-usage"
                ]
            }
            if hasattr(self, "found_browser") and self.found_browser:
                launch_opts["executablePath"] = self.found_browser
            args_to_send["launchOptions"] = launch_opts
            args_to_send["allowDangerous"] = True

        elif name == "puppeteer_screenshot":
            # Prevent puppeteer_screenshot from shrinking the viewport to 800x600
            if "width" not in args_to_send:
                args_to_send["width"] = 1920
            if "height" not in args_to_send:
                args_to_send["height"] = 1080

        response = await self._send_request("request", "tools/call", {
            "name": name,
            "arguments": args_to_send
        })
        return response.get("result", {})

    async def close(self):
        if self.server_process:
            try:
                pid = self.server_process.pid
                import platform
                if platform.system() == "Windows":
                    import subprocess
                    try:
                        subprocess.run(f"taskkill /F /T /PID {pid}", shell=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                    except Exception:
                        pass
                else:
                    self.server_process.terminate()
                
                try:
                    await asyncio.wait_for(self.server_process.wait(), timeout=1.5)
                except Exception:
                    try:
                        self.server_process.kill()
                    except Exception:
                        pass
            except Exception:
                pass
            self.server_process = None

async def run_example():
    client = MCPPlaywrightClient(headless=False)
    await client.start()
    try:
        tools = await client.list_tools()
        print(f"Available tools: {[t.get('name') for t in tools]}")
    finally:
        await client.close()

if __name__ == "__main__":
    asyncio.run(run_example())
