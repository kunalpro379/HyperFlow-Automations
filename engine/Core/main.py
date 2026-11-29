from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import sys
import os

# Add Core and repository root to sys.path so `actions` and `engine` resolve cleanly
_CORE_DIR = os.path.dirname(os.path.abspath(__file__))
_REPO_ROOT = os.path.abspath(os.path.join(_CORE_DIR, "..", ".."))
for _p in (_CORE_DIR, _REPO_ROOT):
    if _p not in sys.path:
        sys.path.insert(0, _p)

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
from actions.MCPBrowser.main import MCPBrowserActionRegistry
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

_BROWSER_ACTION_MAP = {
    "navigate": "browser_navigate", "go_back": "browser_go_back",
    "go_forward": "browser_go_forward", "reload": "browser_reload",
    "new_tab": "browser_new_tab", "close_tab": "browser_close_tab",
    "switch_tab": "browser_switch_tab",
    "click": "browser_click", "double_click": "browser_double_click",
    "right_click": "browser_right_click", "hover": "browser_hover",
    "drag_drop": "browser_drag_drop",
    "fill": "browser_fill", "type_slowly": "browser_type_slowly",
    "clear_fill": "browser_clear_fill", "press": "browser_press",
    "key_combination": "browser_key_combination", "focus": "browser_focus",
    "dropdown": "browser_dropdown", "check": "browser_check",
    "uncheck": "browser_check", "file_upload": "browser_file_upload",
    "submit_form": "browser_submit_form",
    "extract_text": "browser_extract_text", "extract_html": "browser_extract_html",
    "extract_table": "browser_extract_table", "extract_list": "browser_extract_list",
    "extract_links": "browser_extract_links",
    "get_attribute": "browser_get_attribute",
    "get_all_attributes": "browser_get_all_attributes",
    "page_info": "browser_page_info", "count_elements": "browser_count_elements",
    "element_exists": "browser_element_exists",
    "wait_visible": "browser_wait", "wait_for_url": "browser_wait_for_url",
    "wait_for_load": "browser_wait_for_load",
    "wait_for_response": "browser_wait_for_response",
    "scroll": "browser_scroll", "scroll_to": "browser_scroll_to",
    "set_viewport": "browser_set_viewport",
    "emulate_device": "browser_emulate_device",
    "screenshot": "browser_screenshot", "execute_js": "browser_execute_js",
    "handle_dialog": "browser_handle_dialog", "highlight": "browser_highlight",
    "get_cookies": "browser_get_cookies", "set_cookie": "browser_set_cookie",
    "clear_cookies": "browser_clear_cookies",
    "intercept_request": "browser_intercept_request",
}

_NO_SELECTOR_ACTIONS = {
    "browser_navigate", "browser_go_back", "browser_go_forward", "browser_reload",
    "browser_new_tab", "browser_close_tab", "browser_switch_tab", "browser_scroll",
    "browser_set_viewport", "browser_emulate_device", "browser_screenshot",
    "browser_execute_js", "browser_handle_dialog", "browser_get_cookies",
    "browser_set_cookie", "browser_clear_cookies", "browser_intercept_request",
    "browser_wait_for_url", "browser_wait_for_load", "browser_wait_for_response",
    "browser_page_info", "browser_get_url", "browser_get_title",
}


def _run_deterministic_browser(node_data: dict):
    """browser_automation node: explicit action -> Playwright action registry.

    Returns None when no concrete action is set (falls back to agentic path).
    Selector pinned -> zero LLM; prompt-only target -> harness resolves selector.
    """
    action = (node_data.get("action") or "").strip().lower()
    mapped = _BROWSER_ACTION_MAP.get(action)
    if not mapped or mapped not in BROWSER_NODE_TYPES:
        return None
    exec_data = dict(node_data)
    exec_data["type"] = mapped
    exec_data.setdefault("selector", node_data.get("selector") or "")
    value = node_data.get("value")
    if value:
        exec_data.setdefault("value", value)
        if mapped in ("browser_navigate", "browser_goto", "browser_open_tab"):
            exec_data.setdefault("url", value)
        if action == "uncheck":
            exec_data["checked"] = False
    needs_selector = mapped not in _NO_SELECTOR_ACTIONS
    if needs_selector and not (exec_data.get("selector") or "").strip() \
            and (node_data.get("prompt") or "").strip():
        try:
            from engine.BrowserAutomation import optimization_service
            resolved = optimization_service.query_to_selector(
                query=node_data["prompt"],
                action_filter=action,
                tab_id=node_data.get("tabId") or node_data.get("tab_id"),
                model=node_data.get("model"),
            )
            if resolved.get("success") and resolved.get("selector"):
                exec_data["selector"] = resolved["selector"]
                exec_data["candidates"] = resolved.get("candidate_selectors") or []
        except Exception:
            pass
    result = BrowserAutomationActionRegistry.execute_action(exec_data)
    if "error" in result:
        return {"success": False, "error": result["error"]}
    return {"success": True, "output": result.get("output", result),
            "action": mapped}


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

    elif node_type in ("browser_automation", "browser_agent"):
        try:
            if node_type == "browser_automation":
                det = _run_deterministic_browser(node_data)
                if det is not None:
                    return det
            from engine.BrowserAutomation import optimization_service
            result = optimization_service.execute_prompt_step(node_data)
            if not isinstance(result, dict):
                return {"success": True, "output": str(result)}
            if result.get("success") is False and result.get("error"):
                return {**result, "success": False, "error": str(result["error"])}
            result.pop("entry", None)
            result.pop("candidate_selectors", None)
            summary_out = result.get("output")
            if isinstance(summary_out, dict):
                summary_out = summary_out.get("message") or summary_out.get("url") or f"Completed {len(result.get('steps') or []) or 1} action(s)."
            elif summary_out is None:
                steps_list = result.get("steps")
                if isinstance(steps_list, list):
                    ok_cnt = sum(1 for s in steps_list if isinstance(s, dict) and s.get("success"))
                    summary_out = f"Completed {ok_cnt}/{len(steps_list)} action(s)."
                else:
                    summary_out = result.get("label") or result.get("selector") or "Done"
            return {**result, "success": bool(result.get("success", True)), "output": str(summary_out)}
        except Exception as e:
            return {"success": False, "error": str(e)}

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

    elif node_type == "mcp_browser":
        try:
            result = MCPBrowserActionRegistry.execute_action(node_data)
            if result.get("success") is False and result.get("error"):
                return {"success": False, "error": result["error"]}
            return {"success": True, "output": result.get("output", result)}
        except Exception as e:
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
    from engine.BrowserAutomation import optimization_service
    result = optimization_service.optimize_selector(payload)
    return {"success": True, **result}

@app.post("/browser/selector/inspect")
def browser_selector_inspect(payload: dict):
    """Inspects an existing selector on the live Extension tab and returns its DOM structural hierarchy."""
    from engine.BrowserAutomation import optimization_service
    return optimization_service.inspect_selector_tree(
        selector=(payload.get("selector") or "").strip(),
        eid=payload.get("eid"),
        tab_id=payload.get("tabId"),
        prompt=(payload.get("prompt") or "").strip(),
    )

@app.post("/browser/automation/trial-optimize")
def browser_automation_trial_optimize(payload: dict):
    """Runs multi-round live trial-and-test Python selector optimization against active Chrome tab."""
    from engine.BrowserAutomation import optimization_service
    return optimization_service.trial_optimize_selector(
        selector=(payload.get("selector") or "").strip(),
        element_info=payload.get("elementInfo") or payload.get("fingerprint") or {},
        hierarchy=payload.get("hierarchy") or [],
        tab_id=payload.get("tabId"),
        frame_id=payload.get("frameId"),
        prompt=(payload.get("prompt") or "").strip(),
        eid=payload.get("eid"),
    )

@app.post("/browser/snapshot")
def browser_snapshot(payload: dict):
    """Fetches a filtered, token-budgeted Element Registry (E1..En) from the live Extension tab."""
    from engine.BrowserAutomation import optimization_service
    return optimization_service.get_snapshot(
        query=payload.get("query", ""),
        action_filter=payload.get("actionFilter", ""),
        max_elements=int(payload.get("maxElements", 25)),
        tab_id=payload.get("tabId"),
    )

@app.post("/browser/query-to-selector")
def browser_query_to_selector(payload: dict):
    """Maps a natural-language query to a validated selector via Extension E1..En + Base HarnessAgent."""
    from engine.BrowserAutomation import optimization_service
    query = (payload.get("query") or "").strip()
    if not query:
        return {"success": False, "error": "query is required"}
    return optimization_service.query_to_selector(
        query=query,
        action_filter=payload.get("actionFilter", ""),
        tab_id=payload.get("tabId"),
        model=payload.get("model"),
    )

@app.post("/browser/automation/optimize")
def browser_automation_optimize(payload: dict):
    """Queues reference-tree content selection + Python-only background selector optimization."""
    from engine.BrowserAutomation import optimization_service
    prompt = (payload.get("prompt") or payload.get("query") or "").strip()
    if not prompt:
        return {"success": False, "error": "prompt is required"}
    return optimization_service.submit_background_optimization(
        prompt=prompt,
        action_filter=payload.get("actionFilter", ""),
        tab_id=payload.get("tabId"),
        model=payload.get("model"),
        mode=payload.get("mode") or "finetune",
    )

@app.get("/browser/automation/status/{job_id}")
def browser_automation_status(job_id: str):
    """Polls status/result of a background browser selector optimization job."""
    from engine.BrowserAutomation import optimization_service
    return optimization_service.get_background_optimization(job_id)

@app.post("/browser/agent-run")
def browser_agent_run(payload: dict):
    """Runs the bounded agent loop directly (sidebar prompt bar) with live step events."""
    from engine.BrowserAutomation import optimization_service
    prompt = (payload.get("prompt") or payload.get("task") or "").strip()
    if not prompt:
        return {"success": False, "error": "prompt is required"}
    return optimization_service.run_agentic_prompt(
        prompt=prompt,
        tab_id=payload.get("tabId") or payload.get("tab_id"),
        model=payload.get("model"),
        max_steps=int(payload.get("maxSteps") or 8),
        use_trusted=bool(payload.get("useTrustedCdp")),
        node_id=payload.get("nodeId") or payload.get("node_id"),
        mode=payload.get("mode") or "live",
    )

@app.post("/browser/compile")
def browser_compile_workflow(payload: dict):
    """Normalizes recorded browser events into a deterministic, versioned WorkflowDSL."""
    from engine.BrowserAutomation import optimization_service
    return optimization_service.compile_workflow(
        workflow_id=payload.get("id") or "recorded_workflow",
        name=payload.get("name") or "Recorded Workflow",
        raw_events=payload.get("events") or payload.get("steps") or [],
        save=bool(payload.get("save", True)),
    )

@app.get("/browser/profiles/{domain}")
def get_site_profile(domain: str):
    """Returns learned locators and wait strategies for a domain."""
    from engine.BrowserAutomation import optimization_service
    return {"success": True, "profile": optimization_service.store.load_site_profile(domain).to_dict()}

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
