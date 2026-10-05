import google.generativeai as genai

def execute_gemini_call(node_data: dict) -> dict:
    api_key = node_data.get("apiKey", "")
    if not api_key:
        return {"error": "API Key is required for Gemini provider."}
    
    prompt = node_data.get("prompt", "")
    system_prompt = node_data.get("systemPrompt", "")
    model_name = node_data.get("model", "gemini-1.5-pro")
    
    try:
        genai.configure(api_key=api_key)
        model = genai.GenerativeModel(
            model_name=model_name,
            system_instruction=system_prompt if system_prompt else None
        )
        response = model.generate_content(prompt)
        return {"success": True, "output": response.text}
    except Exception as e:
        return {"error": str(e)}
