from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import sys
import os

# Add the current directory to sys.path so we can import actions
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

# Tolerate Unicode output on Windows consoles (cp1252/charmap)
try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

from actions.LLM.main import LLMActionRegistry
from actions.WebScraping.main import WebScrapingActionRegistry
from actions.CodeExecution.main import CodeExecutionActionRegistry
from actions.Tools.main import ToolsActionRegistry
from actions.LangChain.main import LangChainActionRegistry
from actions.LangGraph.main import LangGraphActionRegistry
from actions.BrowserAutomation.main import BrowserAutomationActionRegistry, BROWSER_NODE_TYPES
from actions.AgenticBrowser.main import AgenticBrowserActionRegistry, AGENTIC_NODE_TYPES
from actions.WindowsAutomation.main import WindowsAutomationActionRegistry, WINDOWS_NODE_TYPES
from actions.excel.main import ExcelActionRegistry
from actions.Display.executor import execute as display_execute
from actions.Extensions.main import ExtensionsRegistry
from actions.SQL.main import SQLActionRegistry
from MCPs.registry import mcp_registry

app = FastAPI(title="Automation Backend", version="2.0")

# ─── Mount Harness ConnectorService Router ───────────────────────────────────
try:
    root_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
    if root_path not in sys.path:
        sys.path.insert(0, root_path)
    from services.ConnectorService.server import router as harness_router
    app.include_router(harness_router)
    print("[OK] Harness ConnectorService router mounted at /harness.")
except Exception as _e:
    print(f"Notice: Harness ConnectorService router skipped: {_e}")

# ─── CORS — allow Node server (3000) and Dashboard (5173/5174) ───────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173", "http://localhost:5174", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Main Execution Endpoint ──────────────────────────────────────────────────

@app.post("/action/execute")
def execute_action(node_data: dict):
    node_type = node_data.get("type", "unknown")
    node_label = node_data.get("label", "Unnamed")

    print(f"\n{'='*60}")
    print(f"-> EXECUTING NODE: [{node_type.upper()}] - {node_label}")
    print(f"{'='*60}")
    print(f"Payload: {node_data.get('url') or node_data.get('selector') or node_data.get('prompt') or '(no main parameter)'}")

    if node_type in ["chain", "langgraph"]:
        try:
            result = LLMActionRegistry.execute_action(node_data)
            if "error" in result:
                return {"success": False, "error": result["error"]}
            return {"success": True, "output": result.get("output", "Success")}
        except Exception as e:
            print(f"Error executing LLM action: {str(e)}")
            return {"success": False, "error": str(e)}

    elif node_type == "webscraper":
        try:
            result = WebScrapingActionRegistry.execute_action(node_data)
            if "error" in result:
                return {"success": False, "error": result["error"]}
            return {"success": True, "output": result.get("output", "Success")}
        except Exception as e:
            print(f"Error executing WebScraper action: {str(e)}")
            return {"success": False, "error": str(e)}

    elif node_type in ["script_py", "script_js", "script_vbs", "run_exe", "execute_code"]:
        try:
            result = CodeExecutionActionRegistry.execute_action(node_data)
            if "error" in result:
                return {"success": False, "error": result["error"]}
            return {"success": True, "output": result.get("output", "Success")}
        except Exception as e:
            print(f"Error executing Code action: {str(e)}")
            return {"success": False, "error": str(e)}

    elif node_type in ["http", "readfile"]:
        try:
            result = ToolsActionRegistry.execute_action(node_data)
            if "error" in result: return {"success": False, "error": result["error"]}
            return {"success": True, "output": result.get("output", "Success")}
        except Exception as e: return {"success": False, "error": str(e)}

    elif node_type in ["retriever", "memory", "document", "text_splitter", "embeddings", "structured_output"]:
        try:
            result = LangChainActionRegistry.execute_action(node_data)
            if "error" in result: return {"success": False, "error": result["error"]}
            return {"success": True, "output": result.get("output", "Success")}
        except Exception as e: return {"success": False, "error": str(e)}

    elif node_type in AGENTIC_NODE_TYPES:
        try:
            result = AgenticBrowserActionRegistry.execute_action(node_data)
            if "error" in result and not result.get("success", True):
                return {"success": False, "error": result["error"]}
            return {"success": True, "output": result.get("output", result)}
        except Exception as e: return {"success": False, "error": str(e)}

    elif node_type in BROWSER_NODE_TYPES:
        try:
            result = BrowserAutomationActionRegistry.execute_action(node_data)
            if "error" in result: return {"success": False, "error": result["error"]}
            return {
                "success": True,
                "output": result.get("output", "Success"),
                "code_snippet": result.get("code_snippet"),
                "session_script": result.get("session_script")
            }
        except Exception as e: return {"success": False, "error": str(e)}

    elif node_type in ["langgraph_tool", "langgraph_router", "human", "subagent", "state_manager", "send_map", "checkpoint"]:
        try:
            result = LangGraphActionRegistry.execute_action(node_data)
            if "error" in result: return {"success": False, "error": result["error"]}
            return {"success": True, "output": result.get("output", "Success")}
        except Exception as e: return {"success": False, "error": str(e)}

    elif node_type in WINDOWS_NODE_TYPES:
        try:
            result = WindowsAutomationActionRegistry.execute_action(node_data)
            if "error" in result: return {"success": False, "error": result["error"]}
            return {"success": True, "output": result.get("output", "Success")}
        except Exception as e: return {"success": False, "error": str(e)}

    elif node_type.startswith("excel_"):
        try:
            result = ExcelActionRegistry.execute_action(node_data)
            if "error" in result: return {"success": False, "error": result["error"]}
            return {"success": True, "output": result.get("output", "Success")}
        except Exception as e: return {"success": False, "error": str(e)}

    elif node_type == "database":
        try:
            result = SQLActionRegistry.execute_action(node_data)
            if "error" in result: return {"success": False, "error": result["error"]}
            return {"success": True, "output": result.get("output", "Success")}
        except Exception as e: return {"success": False, "error": str(e)}

    elif node_type in ["form_input", "form_selection"] or node_type.startswith("util_") or node_type.startswith("logic_") or node_type.startswith("ds_"):
        try:
            result = ExtensionsRegistry.execute_action(node_data)
            if "error" in result: return {"success": False, "error": result["error"]}
            return {"success": True, "output": result.get("output", "Success")}
        except Exception as e: return {"success": False, "error": str(e)}

    elif node_type == "display":
        try:
            result = display_execute(node_data)
            if "error" in result:
                print(f"[ERROR] {result['error']}")
                return {"success": False, "error": result["error"]}
            print(f"[SUCCESS] {result.get('output')}")
            return {"success": True, "output": result.get("output", {})}
        except Exception as e:
            print(f"[ERROR] {str(e)}")
            return {"success": False, "error": str(e)}

    elif node_type in ["mcp_tool", "mcp_server", "mcp_node"]:
        try:
            server_id = node_data.get("serverId") or node_data.get("server_id") or node_data.get("server") or node_data.get("mcpServer") or node_data.get("upstreamMcpServer") or "excel"
            tool_name = node_data.get("toolName") or node_data.get("tool_name") or node_data.get("tool") or ""
            arguments = node_data.get("arguments") or node_data.get("params") or node_data.get("payload") or {}
            result = mcp_registry.execute_tool(server_id=server_id, tool_name=tool_name, arguments=arguments)
            if not result.get("success"):
                return {"success": False, "error": result.get("error", "MCP tool execution failed")}
            return {"success": True, "output": result.get("output", result)}
        except Exception as e:
            return {"success": False, "error": str(e)}

    print(f"[ERROR] Unknown action type: {node_type}")
    return {"success": False, "error": f"Unknown action type: {node_type}"}


# ─── Health check ─────────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return {"status": "ok", "message": "Automation Backend is running"}

# ─── Browser Automation & CodeGen Endpoints ───────────────────────────────────

@app.get("/browser/actions")
def get_browser_actions():
    """Returns structured catalog of all available browser automation actions."""
    return {"success": True, "categories": BrowserAutomationActionRegistry.get_actions_catalog()}

@app.post("/browser/codegen")
def generate_browser_code(payload: dict):
    """Generates Playwright automation code for provided workflow steps."""
    steps = payload.get("steps", [])
    is_async = payload.get("isAsync", True)
    script = BrowserAutomationActionRegistry.generate_playwright_script(steps, is_async=is_async)
    return {"success": True, "script": script}

@app.get("/browser/session/{session_id}/script")
def get_session_script(session_id: str):
    """Retrieves the live recorded Playwright script for an active session."""
    script = BrowserAutomationActionRegistry.get_session_script(session_id)
    return {"success": True, "session_id": session_id, "script": script}

@app.post("/browser/selector/optimize")
def optimize_browser_selector(payload: dict):
    """Generates scored multi-attribute candidate selectors and the top optimal selector."""
    result = BrowserAutomationActionRegistry.optimize_selector(payload)
    return {"success": True, **result}

# ─── MCP Protocol Endpoints ───────────────────────────────────────────────────

@app.get("/mcp/servers")
def get_mcp_servers():
    """Lists all registered MCP servers with current status."""
    return {"success": True, "servers": mcp_registry.list_servers()}

@app.post("/mcp/toggle")
def toggle_mcp_server(payload: dict):
    """Toggle a specific MCP server on/off."""
    server_id = payload.get("id") or payload.get("serverId")
    enabled = payload.get("enabled", True)
    if not server_id:
        return {"success": False, "error": "Missing server ID"}
    return mcp_registry.toggle_server(server_id, enabled)

@app.post("/mcp/toggle-all")
def toggle_all_mcp_servers(payload: dict):
    """Activates or deactivates ALL MCP servers simultaneously when user flips global MCP toggle."""
    enabled = payload.get("enabled", True)
    return mcp_registry.set_all_mcp_support(enabled)

@app.post("/mcp/settings")
def update_mcp_settings(payload: dict):
    """Update settings (command, args, env, etc.) for an MCP server."""
    server_id = payload.get("id") or payload.get("serverId")
    settings = payload.get("settings") or payload
    if not server_id:
        return {"success": False, "error": "Missing server ID"}
    return mcp_registry.update_server_settings(server_id, settings)

@app.post("/mcp/add")
def add_mcp_server(payload: dict):
    """Add a new custom MCP server."""
    return mcp_registry.add_server(payload)

@app.post("/mcp/delete")
def delete_mcp_server(payload: dict):
    """Remove an MCP server."""
    server_id = payload.get("id") or payload.get("serverId")
    if not server_id:
        return {"success": False, "error": "Missing server ID"}
    return mcp_registry.delete_server(server_id)

@app.post("/mcp/tools")
def get_server_tools(payload: dict):
    """Dynamically fetches all available tools from a running MCP server."""
    server_id = payload.get("id") or payload.get("serverId")
    if not server_id:
        return {"success": False, "error": "Missing server ID"}
    tools = mcp_registry.discover_server_tools_sync(server_id)
    return {"success": True, "tools": tools}

@app.post("/mcp/execute")
def execute_mcp_tool(payload: dict):
    """Execute a specific MCP tool directly."""
    server_id = payload.get("serverId") or payload.get("server_id") or payload.get("id") or ""
    tool_name = payload.get("toolName") or payload.get("tool_name") or payload.get("tool") or ""
    arguments = payload.get("arguments") or payload.get("params") or {}
    return mcp_registry.execute_tool(server_id=server_id, tool_name=tool_name, arguments=arguments)

@app.get("/windows")
def get_windows():
    try:
        import pywinauto
        elems = pywinauto.findwindows.find_elements(visible_only=True)
        titles = list(set([e.name for e in elems if e.name]))
        return {"success": True, "windows": sorted(titles)}
    except Exception as e:
        return {"success": False, "error": str(e)}

@app.post("/action/reply")
def reply_action(payload: dict):
    """Provides human response to waiting agents (Human-in-the-Loop)."""
    msg = payload.get("message") or payload.get("reply") or payload.get("content") or "Confirmed"
    global global_human_reply
    global_human_reply = msg
    print(f"[Core Main] Human-in-the-loop reply registered: {msg}")
    return {"success": True, "reply": msg}

if __name__ == "__main__":
    print("Starting Python execution backend on port 8000...")
    uvicorn.run(app, host="0.0.0.0", port=8000)
