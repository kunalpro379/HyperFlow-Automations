import anthropic

def execute_claude_call(node_data: dict) -> dict:
    api_key = node_data.get("apiKey", "")
    if not api_key:
        return {"error": "API Key is required for Claude provider."}
    
    prompt = node_data.get("prompt", "")
    model = node_data.get("model", "claude-3-5-sonnet-20240620")
    
    try:
        client = anthropic.Anthropic(api_key=api_key)
        response = client.messages.create(
            model=model,
            max_tokens=1024,
            system=node_data.get("systemPrompt", "You are a helpful assistant."),
            messages=[
                {"role": "user", "content": prompt}
            ]
        )
        return {"success": True, "output": response.content[0].text}
    except Exception as e:
        return {"error": str(e)}
