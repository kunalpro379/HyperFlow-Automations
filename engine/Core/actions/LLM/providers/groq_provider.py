import groq
import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..')))

def execute_groq_call(node_data: dict) -> dict:
    api_key = node_data.get("apiKey", "")
    if not api_key:
        return {"error": "API Key is required for Groq provider."}
    
    prompt = node_data.get("prompt", "")
    model = (node_data.get("model") or node_data.get("upstreamModel") or "").strip()
    if not model:
        model = "openai/gpt-oss-20b"

    use_mcp = node_data.get("useMCP", False) or bool(node_data.get("mcpServer")) or bool(node_data.get("upstreamMcpServer"))
    mcp_server = node_data.get("mcpServer") or node_data.get("upstreamMcpServer") or "excel"
    
    try:
        client = groq.Groq(api_key=api_key)

        # Resilient completion using the exact user-specified model first
        GROQ_FALLBACK_MODELS = [
            model,
            "openai/gpt-oss-20b",
            "openai/gpt-oss-120b",
            "qwen/qwen3.8-27b"
        ]

        last_error = None
        for candidate_model in list(dict.fromkeys(GROQ_FALLBACK_MODELS)):
            try:
                if use_mcp:
                    import asyncio
                    # If Playwright browser agent specifically requested
                    if mcp_server == "playwright" and (node_data.get("useBrowserAgent") or "browser" in node_data.get("systemPrompt", "").lower()):
                        try:
                            from actions.MCPBrowser.llm_node import run_openai_with_mcp
                            is_headless = node_data.get("headless", True)
                            result_text = asyncio.run(run_openai_with_mcp(client, candidate_model, prompt, node_data.get("systemPrompt", "You are a helpful assistant."), headless=is_headless))
                            return {"success": True, "output": result_text}
                        except Exception as e:
                            print(f"[Groq MCP Playwright Fallback with {candidate_model}]: {e}")
                            if "model_not_found" in str(e) or "404" in str(e):
                                continue

                    from ..mcp_executor import run_openai_with_mcp_server
                    result_text = asyncio.run(run_openai_with_mcp_server(
                        client=client,
                        model=candidate_model,
                        prompt=prompt,
                        system_prompt=node_data.get("systemPrompt", "You are a helpful assistant with access to MCP tools."),
                        server_id=mcp_server
                    ))
                    return {"success": True, "output": result_text}

                response = client.chat.completions.create(
                    model=candidate_model,
                    messages=[
                        {"role": "system", "content": node_data.get("systemPrompt", "You are a helpful assistant.")},
                        {"role": "user", "content": prompt}
                    ]
                )
                return {"success": True, "output": response.choices[0].message.content}
            except Exception as e:
                last_error = e
                err_s = str(e)
                if any(x in err_s.lower() for x in ["model_not_found", "404", "does not exist", "decommissioned", "not supported", "model_decommissioned", "400"]):
                    print(f"[GroqProvider] Model '{candidate_model}' not available or error ({err_s[:80]}). Trying next fallback model...")
                    continue
                else:
                    return {"error": str(e)}

        return {"error": str(last_error) if last_error else "Failed to run Groq completion."}
    except Exception as e:
        return {"error": str(e)}
