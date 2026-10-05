import openai

def execute_openai_call(node_data: dict) -> dict:
    api_key = node_data.get("apiKey", "")
    if not api_key:
        return {"error": "API Key is required for OpenAI provider."}
    
    prompt = node_data.get("prompt", "Hello! This is a test prompt.")
    model = node_data.get("model", "gpt-4o")
    
    try:
        # Initialize client (for modern openai>=1.0.0)
        client = openai.OpenAI(api_key=api_key)
        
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
