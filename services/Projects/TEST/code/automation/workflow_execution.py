"""
================================================================================
  WORKFLOW ENGINE - AUTOMATION RUNTIME SCRIPT
  Pipeline Execution Sequence: 5 Steps
  Engine API Endpoint: http://127.0.0.1:8000/action/execute
================================================================================
Requirements: Python 3.10+ (Uses Standard Library - zero pip packages required)
To run this workflow script directly:
    $ python workflow_execution.py
"""

import os
import sys
import json
import time
import asyncio
import urllib.request
import urllib.error
from datetime import datetime
from typing import Any, Dict, Optional

if sys.platform == "win32":
    try:
        if hasattr(sys.stdout, "reconfigure"):
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        if hasattr(sys.stderr, "reconfigure"):
            sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

ENGINE_API_URL = os.environ.get("WORKFLOW_ENGINE_URL", "http://127.0.0.1:8000/action/execute")
TOTAL_STEPS = 5

def call_backend_action(node_payload: Dict[str, Any], timeout: int = 120) -> Dict[str, Any]:
    req_body = json.dumps(node_payload).encode("utf-8")
    req = urllib.request.Request(
        url=ENGINE_API_URL,
        data=req_body,
        headers={"Content-Type": "application/json", "Accept": "application/json"}
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as response:
            raw = response.read().decode("utf-8")
            return json.loads(raw)
    except urllib.error.URLError as e:
        return {"success": False, "error": f"Failed to reach engine at {ENGINE_API_URL}: {e}"}
    except Exception as e:
        return {"success": False, "error": f"Unexpected execution exception: {str(e)}"}

async def execute_step(step_idx: int, label: str, node_type: str, payload: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
    timestamp = datetime.now().strftime("%H:%M:%S")
    print(f"\n[{timestamp}] > [Step {step_idx}/{TOTAL_STEPS}] Executing: {label} ({node_type})")
    payload_copy = dict(payload)
    payload_copy["inputContext"] = context
    start_time = time.time()
    loop = asyncio.get_running_loop()
    result = await loop.run_in_executor(None, call_backend_action, payload_copy)
    duration = time.time() - start_time
    if result.get("success", False):
        print(f"[{datetime.now().strftime('%H:%M:%S')}] [OK] Step {step_idx} Completed in {duration:.2f}s")
    else:
        print(f"[{datetime.now().strftime('%H:%M:%S')}] [FAIL] Step {step_idx} Failed: {result.get('error')}")
    return result

async def run_workflow() -> Dict[str, Any]:
    context: Dict[str, Any] = {}
    print(f"Starting pipeline execution with {total} steps...")

    # ── Step 1: User Query Trigger ──
    step_1_payload = {
        "id": "mas_1",
        "type": "trigger",
        "label": "User Query Trigger",
        "icon": "Webhook",
        "color": "#10b981",
        "desc": "Captures incoming request: { \"task\": \"Analyze NVIDIA Q3 earnings and write an executive briefing\" }",
        "outputVar": "user_task"
}
    step_1_res = await execute_step(1, "User Query Trigger", "customNode", step_1_payload, context)
    context["step_1_res"] = step_1_res

    # ── Step 2: Supervisor / Router Agent ──
    step_2_payload = {
        "id": "mas_2",
        "type": "subagent",
        "label": "Supervisor / Router Agent",
        "icon": "Cpu",
        "color": "#8b5cf6",
        "desc": "Master supervisor: evaluates user goal, chooses appropriate specialist subagent, sets up task parameters",
        "provider": "groq",
        "model": "openai/gpt-oss-20b",
        "systemPrompt": "You are the Master Orchestration Supervisor. Given a high-level user request, break it down and delegate to the right specialist sub-agent (Web Researcher, Data Analyst, or Code Generator). Output the selected specialist and structured sub-task instructions.",
        "task": "[user_task]",
        "outputVar": "supervisor_plan"
}
    step_2_res = await execute_step(2, "Supervisor / Router Agent", "customNode", step_2_payload, context)
    context["step_2_res"] = step_2_res

    # ── Step 3: Web Researcher Sub-Agent ──
    step_3_payload = {
        "id": "mas_3",
        "type": "subagent",
        "label": "Web Researcher Sub-Agent",
        "icon": "Search",
        "color": "#0284c7",
        "desc": "Specialist Sub-Agent #1: Researches web, extracts live figures, and summarizes citations",
        "provider": "groq",
        "model": "openai/gpt-oss-20b",
        "systemPrompt": "You are a deep-dive Web Research Specialist Agent. Retrieve, analyze, and synthesize facts, tables, and news on the topic.",
        "task": "Extract all relevant factual insights based on the supervisor instructions: [supervisor_plan]",
        "outputVar": "research_findings"
}
    step_3_res = await execute_step(3, "Web Researcher Sub-Agent", "customNode", step_3_payload, context)
    context["step_3_res"] = step_3_res

    # ── Step 4: Code & Data Specialist ──
    step_4_payload = {
        "id": "mas_4",
        "type": "subagent",
        "label": "Code & Data Specialist",
        "icon": "Terminal",
        "color": "#10b981",
        "desc": "Specialist Sub-Agent #2: Writes computation scripts, cleans data, and generates structured statistics",
        "provider": "groq",
        "model": "openai/gpt-oss-20b",
        "systemPrompt": "You are a specialized Python and Data Analysis Agent. Create executable calculations, statistics, and verifiable formulas for the given task.",
        "task": "Generate data calculations and analysis for: [supervisor_plan]",
        "outputVar": "code_analysis"
}
    step_4_res = await execute_step(4, "Code & Data Specialist", "customNode", step_4_payload, context)
    context["step_4_res"] = step_4_res

    # ── Step 5: Synthesizer & Executive Briefing ──
    step_5_payload = {
        "id": "mas_5",
        "type": "chain",
        "label": "Synthesizer & Executive Briefing",
        "icon": "Sparkles",
        "color": "#6366f1",
        "desc": "Merges researcher insights and code findings into a polished final briefing for the user",
        "provider": "groq",
        "model": "openai/gpt-oss-20b",
        "systemPrompt": "You are an Executive Briefing Synthesizer. Combine the multi-agent findings into a clear, publication-ready executive summary with sections, action items, and data tables.",
        "prompt": "Synthesize the findings from our specialist agents into a final report:\n\nResearch Findings:\n[research_findings]\n\nCode & Data Analysis:\n[code_analysis]",
        "outputVar": "final_agent_briefing"
}
    step_5_res = await execute_step(5, "Synthesizer & Executive Briefing", "customNode", step_5_payload, context)
    context["step_5_res"] = step_5_res

    return context

if __name__ == "__main__":
    asyncio.run(run_workflow())
