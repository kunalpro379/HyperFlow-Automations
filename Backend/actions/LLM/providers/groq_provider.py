import groq

def execute_groq_call(node_data: dict) -> dict:
    api_key = node_data.get("apiKey", "")
    if not api_key:
        return {"error": "API Key is required for Groq provider."}
    
    prompt = node_data.get("prompt", "")
    model = node_data.get("model", "llama3-70b-8192")
    
    try:
        client = groq.Groq(api_key=api_key)
        response = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": node_data.get("systemPrompt", "You are a helpful assistant.")},
                {"role": "user", "content": prompt}
            ]
        )
        return {"success": True, "output": response.choices[0].message.content}
    except Exception as e:
        return {"error": str(e)}
