from openai import AzureOpenAI

def execute_azure_call(node_data: dict) -> dict:
    api_key = node_data.get("apiKey", "")
    endpoint = node_data.get("azureEndpoint", "")
    if not api_key or not endpoint:
        return {"error": "API Key and Azure Endpoint are required for Azure provider."}
    
    prompt = node_data.get("prompt", "")
    model = node_data.get("model", "gpt-4o")
    
    try:
        client = AzureOpenAI(
            api_key=api_key,
            api_version="2024-02-01",
            azure_endpoint=endpoint
        )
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
