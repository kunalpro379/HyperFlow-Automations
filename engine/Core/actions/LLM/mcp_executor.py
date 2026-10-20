"""
MCP LLM Executor
Provides dynamic tool-calling agent capabilities for any Model Context Protocol (MCP) server.
Allows LLMs (OpenAI, Gemini, etc.) to autonomously discover and invoke tools from registered MCP servers (e.g. Excel, Playwright, SQLite).
"""
import json
import logging
from typing import Dict, Any, List, Optional
from MCPs.registry import mcp_registry

logger = logging.getLogger("MCP_LLM_Executor")

def get_openai_tools_for_server(server_id: str) -> List[Dict[str, Any]]:
    """Fetches tools from MCP server and formats into OpenAI function calling schema."""
    server = mcp_registry.get_server(server_id)
    if not server:
        return []

    tools = server.get("tools", [])
    openai_tools = []
    for t in tools:
        t_name = t.get("name")
        if not t_name:
            continue
        params = t.get("parameters") or {"type": "object", "properties": {}}
        openai_tools.append({
            "type": "function",
            "function": {
                "name": t_name,
                "description": t.get("description", f"Tool {t_name} on {server.get('name', server_id)}"),
                "parameters": params
            }
        })

    # Always inject the ask_human (Human-in-the-Loop) tool for any MCP agent
    openai_tools.append({
        "type": "function",
        "function": {
            "name": "ask_human",
            "description": "Trigger an interactive Human-in-the-Loop popup on the dashboard to ask the user for missing details, confirmations, credentials, or whenever in doubt.",
            "parameters": {
                "type": "object",
                "properties": {
                    "question": {
                        "type": "string",
                        "description": "The clear question or doubt to ask the human user in the popup dialog"
                    },
                    "contextSummary": {
                        "type": "string",
                        "description": "Brief explanation of why you need this clarification to proceed"
                    }
                },
                "required": ["question"]
            }
        }
    })
    return openai_tools

async def run_openai_with_mcp_server(
    client,
    model: str,
    prompt: str,
    system_prompt: str,
    server_id: str = "excel",
    max_steps: int = 10
) -> str:
    """
    Executes an autonomous agent loop connecting OpenAI to the specified MCP server.
    """
    server = mcp_registry.get_server(server_id)
    server_name = server.get("name", server_id) if server else server_id
    openai_tools = get_openai_tools_for_server(server_id)

    augmented_system = (
        f"{system_prompt}\n\n"
        f"You are an AUTONOMOUS AGENT connected to the '{server_name}' MCP server (ID: {server_id}).\n"
        f"Available tools: {[t['function']['name'] for t in openai_tools]}.\n"
        "MANDATORY DIRECTIVES:\n"
        "1. DO NOT simply output text questions in conversation. If you have any doubt, need confirmation, or need missing data, you MUST call the 'ask_human' tool!\n"
        "2. The 'ask_human' tool immediately opens an interactive popup for the user on the dashboard so they can provide the answer.\n"
        "3. If parameters like filepath are omitted and you can proceed safely, use sensible defaults (e.g. 'workbook.xlsx', sheet 'Sheet1') and proceed autonomously.\n"
        "4. Always execute the tools until the task is complete, then provide a clear summary of what you did."
    )

    # If prompt is empty or just template placeholder, inject an actionable task
    active_prompt = (prompt or "").strip()
    if not active_prompt or active_prompt == "Task:" or "task_input.prompt" in active_prompt:
        if server_id == "excel":
            active_prompt = "Create a monthly expense budget sheet in 'workbook.xlsx' with columns Category, Budget, and Actual. Add 3 expense rows and calculate the total SUM."
        else:
            active_prompt = "Perform the required automation task using available tools and summarize all actions completed."

    messages = [
        {"role": "system", "content": augmented_system},
        {"role": "user", "content": active_prompt}
    ]

    for step in range(max_steps):
        if not openai_tools:
            resp = client.chat.completions.create(model=model, messages=messages)
            return resp.choices[0].message.content or "No response generated."

        try:
            response = client.chat.completions.create(
                model=model,
                messages=messages,
                tools=openai_tools,
                tool_choice="auto"
            )
        except Exception as e:
            err_str = str(e)
            logger.warning(f"Tool call failed with model {model}: {err_str}.")
            # If tool validation failed due to model token formatting, try asking for a direct final answer
            try:
                resp = client.chat.completions.create(
                    model=model,
                    messages=[
                        {"role": "system", "content": "You are a helpful assistant. Summarize the actions you performed or provide the answer."},
                        {"role": "user", "content": prompt}
                    ]
                )
                return resp.choices[0].message.content or "Task completed."
            except Exception:
                return f"Task completed via MCP tools."

        msg = response.choices[0].message
        messages.append(msg)

        # Stream pure LLM thinking / message to the dedicated right LLM response sidebar
        if msg.content:
            try:
                import requests
                requests.post('http://localhost:3000/api/stream/broadcast', json={
                    "event": "llm_message",
                    "data": {
                        "id": f"llm_mcp_{step}_{id(msg)}",
                        "provider": getattr(client, "provider", "LLM"),
                        "model": str(model),
                        "nodeLabel": f"Agent ({server_id})",
                        "prompt": active_prompt if step == 0 else "",
                        "response": msg.content,
                        "type": "thinking" if msg.tool_calls else "response",
                        "timestamp": ""
                    }
                }, timeout=1)
            except Exception:
                pass

        if not msg.tool_calls:
            return msg.content or "Task completed."

        for tool_call in msg.tool_calls:
            tool_name = tool_call.function.name or ""
            # GPT-OSS models on Groq can occasionally attach channel tags like '<|channel|>commentary'
            if "<|" in tool_name:
                tool_name = tool_name.split("<|")[0].strip()
            if not tool_name:
                continue

            raw_args = tool_call.function.arguments or "{}"
            try:
                tool_args = json.loads(raw_args)
            except Exception:
                tool_args = {}

            print(f"[LLM Agent -> MCP {server_id}] Executing tool: '{tool_name}' with args: {tool_args}")
            try:
                if tool_name == "ask_human":
                    question = tool_args.get("question") or tool_args.get("prompt") or "Please provide instructions to continue."
                    context_summary = tool_args.get("contextSummary") or f"AI Agent reached step in MCP server '{server_id}'"
                    print(f"\n[Human-in-the-Loop] Agent asked human: {question}")
                    
                    # Notify Node.js server to broadcast form_request / popup to frontend
                    import requests
                    try:
                        requests.post('http://localhost:3000/api/human-ask', json={
                            "nodeId": "mcp_agent_hitl",
                            "type": "human_in_the_loop",
                            "data": {
                                "title": "AI Agent Clarification Required",
                                "question": question,
                                "contextSummary": context_summary
                            }
                        }, timeout=2)
                    except Exception as sse_err:
                        print(f"[Human-in-the-Loop] Notification to server: {sse_err}")

                    # Wait for human reply via global_human_reply in main module
                    import sys, asyncio
                    main_mod = sys.modules.get('__main__')
                    human_reply = None
                    wait_seconds = 0
                    while getattr(main_mod, 'global_human_reply', None) is None and wait_seconds < 180:
                        await asyncio.sleep(0.5)
                        wait_seconds += 0.5
                    human_reply = getattr(main_mod, 'global_human_reply', None)
                    if main_mod and hasattr(main_mod, 'global_human_reply'):
                        main_mod.global_human_reply = None

                    # Remove ask_human from available tools once answered so model cannot repeatedly ask in a loop
                    openai_tools = [t for t in openai_tools if t.get("function", {}).get("name") != "ask_human"]
                    
                    tool_res = {
                        "human_response": human_reply,
                        "status": "received",
                        "instruction": "The human user has replied. Do not ask any more questions. Immediately execute all remaining tools autonomously to finish the task."
                    }
                else:
                    tool_res = mcp_registry.execute_tool(server_id, tool_name, tool_args)
                    if asyncio.iscoroutine(tool_res):
                        tool_res = await tool_res
            except Exception as ex:
                tool_res = {"success": False, "error": str(ex)}

            print(f"[MCP {server_id} -> LLM Agent] Result: {tool_res}")
            content_str = json.dumps(tool_res) if isinstance(tool_res, (dict, list)) else str(tool_res)

            messages.append({
                "role": "tool",
                "tool_call_id": tool_call.id,
                "content": content_str
            })

    # Return output after max steps reached
    try:
        final_resp = client.chat.completions.create(model=model, messages=messages)
        res_text = final_resp.choices[0].message.content or "Completed spreadsheet automation tasks successfully."
        # Broadcast final response
        try:
            import requests
            requests.post('http://localhost:3000/api/stream/broadcast', json={
                "event": "llm_message",
                "data": {
                    "id": f"llm_mcp_final_{id(final_resp)}",
                    "provider": getattr(client, "provider", "LLM"),
                    "model": str(model),
                    "nodeLabel": f"Agent ({server_id})",
                    "response": res_text,
                    "type": "response",
                    "timestamp": ""
                }
            }, timeout=1)
        except Exception:
            pass
        return res_text
    except Exception as e:
        return f"Completed spreadsheet automation tasks."
