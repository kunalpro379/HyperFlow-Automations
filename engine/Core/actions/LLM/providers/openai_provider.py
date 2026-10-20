import openai
import sys
import os

# Ensure mcp package can be imported
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..')))

def execute_openai_call(node_data: dict) -> dict:
    api_key = node_data.get("apiKey", "")
    if not api_key:
        return {"error": "API Key is required for OpenAI provider."}
    
    prompt = node_data.get("prompt", "Hello! This is a test prompt.")
    model = node_data.get("model", "gpt-4o")
    use_mcp = node_data.get("useMCP", False) or bool(node_data.get("mcpServer")) or bool(node_data.get("upstreamMcpServer"))
    mcp_server = node_data.get("mcpServer") or node_data.get("upstreamMcpServer") or "excel"

    try:
        # Initialize client (for modern openai>=1.0.0)
        client = openai.OpenAI(api_key=api_key)
        
        if use_mcp:
            import asyncio
            # If Playwright browser agent specifically requested
            if mcp_server == "playwright" and (node_data.get("useBrowserAgent") or "browser" in node_data.get("systemPrompt", "").lower()):
                try:
                    from actions.MCPBrowser.llm_node import run_openai_with_mcp
                    is_headless = node_data.get("headless", True)
                    result_text = asyncio.run(run_openai_with_mcp(client, model, prompt, node_data.get("systemPrompt", "You are a helpful assistant."), headless=is_headless))
                    return {"success": True, "output": result_text}
                except Exception as e:
                    print(f"[OpenAI MCP Fallback]: {e}")
            
            # Universal MCP Server Runner (Excel, SQLite, Filesystem, AWS, Playwright tools)
            from ..mcp_executor import run_openai_with_mcp_server
            result_text = asyncio.run(run_openai_with_mcp_server(
                client=client,
                model=model,
                prompt=prompt,
                system_prompt=node_data.get("systemPrompt", "You are a helpful assistant with access to MCP tools."),
                server_id=mcp_server
            ))
            return {"success": True, "output": result_text}

        response = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": node_data.get("systemPrompt", "You are a helpful assistant.")},
                {"role": "user", "content": prompt}
            ]
        )
        
        result_text = response.choices[0].message.content
        return {"success": True, "output": result_text}
    except Exception as e:
        return {"error": str(e)}

