import google.generativeai as genai

def execute_gemini_call(node_data: dict) -> dict:
    api_key = node_data.get("apiKey", "")
    if not api_key:
        return {"error": "API Key is required for Gemini provider."}
    
    prompt = node_data.get("prompt", "")
    system_prompt = node_data.get("systemPrompt", "")
    model_name = node_data.get("model", "gemini-1.5-pro")
    
    import time
    import re

    genai.configure(api_key=api_key)
    model = genai.GenerativeModel(
        model_name=model_name,
        system_instruction=system_prompt if system_prompt else None
    )

    last_err = None
    for attempt in range(5):
        try:
            response = model.generate_content(prompt)
            return {"success": True, "output": response.text}
        except Exception as e:
            last_err = e
            err_str = str(e)
            if "429" in err_str or "RESOURCE_EXHAUSTED" in err_str:
                wait_sec = 4.0 * (attempt + 1)
                delay_match = re.search(r"retry in (\d+(?:\.\d+)?)s", err_str) or re.search(r"retryDelay': '(\d+)s'", err_str)
                if delay_match:
                    try:
                        wait_sec = min(float(delay_match.group(1)) + 1.0, 30.0)
                    except Exception:
                        pass
                print(f"[GeminiProvider] 429 Quota reached. Auto-waiting {wait_sec:.1f}s before retry {attempt+1}/5...")
                time.sleep(wait_sec)
            else:
                return {"error": err_str}

    return {"error": f"Quota limit reached after retries: {str(last_err)}"}
