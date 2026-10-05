from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import sys
import os

# Add the current directory to sys.path so we can import actions
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from actions.LLM.main import LLMActionRegistry
from actions.WebScraping.main import WebScrapingActionRegistry
from actions.CodeExecution.main import CodeExecutionActionRegistry
from actions.Tools.main import ToolsActionRegistry
from actions.LangChain.main import LangChainActionRegistry
from actions.LangGraph.main import LangGraphActionRegistry
from actions.BrowserAutomation.main import BrowserAutomationActionRegistry, BROWSER_NODE_TYPES
from actions.WindowsAutomation.main import WindowsAutomationActionRegistry, WINDOWS_NODE_TYPES
from actions.excel.main import ExcelActionRegistry
from actions.Display.executor import execute as display_execute
from actions.Extensions.main import ExtensionsRegistry
from actions.SQL.main import SQLActionRegistry

app = FastAPI(title="Automation Backend", version="2.0")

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

    elif node_type in BROWSER_NODE_TYPES:
        try:
            result = BrowserAutomationActionRegistry.execute_action(node_data)
            if "error" in result: return {"success": False, "error": result["error"]}
            return {"success": True, "output": result.get("output", "Success")}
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

    print(f"[ERROR] Unknown action type: {node_type}")
    return {"success": False, "error": f"Unknown action type: {node_type}"}


# ─── Health check ─────────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return {"status": "ok", "message": "Automation Backend is running"}

@app.get("/windows")
def get_windows():
    try:
        import pywinauto
        elems = pywinauto.findwindows.find_elements(visible_only=True)
        titles = list(set([e.name for e in elems if e.name]))
        return {"success": True, "windows": sorted(titles)}
    except Exception as e:
        return {"success": False, "error": str(e)}

if __name__ == "__main__":
    print("Starting Python execution backend on port 8000...")
    uvicorn.run(app, host="0.0.0.0", port=8000)
