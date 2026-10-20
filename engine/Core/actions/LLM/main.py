import sys
import io
import json
import os
import traceback
from .providers.openai_provider import execute_openai_call
from .providers.gemini_provider import execute_gemini_call
from .providers.groq_provider import execute_groq_call
from .providers.claude_provider import execute_claude_call
from .providers.azure_provider import execute_azure_call
from .providers.bedrock_provider import execute_bedrock_call
from .providers.nvidia_provider import execute_nvidia_call

def execute_custom_llm_code(node_data: dict) -> dict:
    """
    Executes custom user Python code to call any LLM or model.
    Passes prompt, context, api_key, model into scope and extracts the result.
    """
    code = node_data.get("customCode", "")
    if not code or not code.strip():
        return {"error": "Custom code mode is enabled, but no Python code was provided."}

    prompt = node_data.get("prompt", "")
    context = node_data.get("inputContext", {})
    api_key = node_data.get("apiKey", "") or node_data.get("upstreamApiKey", "")
    model = node_data.get("model", "") or node_data.get("upstreamModel", "")
    provider = node_data.get("provider", "") or node_data.get("upstreamProvider", "")

    stdout_capture = io.StringIO()
    old_stdout = sys.stdout

    scope = {
        "__name__": "__main__",
        "os": os,
        "sys": sys,
        "json": json,
        "prompt": prompt,
        "context": context,
        "inputContext": context,
        "api_key": api_key,
        "apiKey": api_key,
        "model": model,
        "provider": provider,
        "node_data": node_data,
        "output": None,
        "result": None,
    }

    try:
        sys.stdout = stdout_capture
        exec(code, scope)
    except Exception as e:
        sys.stdout = old_stdout
        err_msg = traceback.format_exc()
        print(f"[Custom LLM Code Error]: {err_msg}")
        return {"error": f"Error in custom LLM Python code: {str(e)}"}
    finally:
        sys.stdout = old_stdout

    captured_out = stdout_capture.getvalue().strip()

    # Determine output
    res = None
    if scope.get("output") is not None:
        res = scope["output"]
    elif scope.get("result") is not None:
        res = scope["result"]
    elif callable(scope.get("execute")):
        try:
            res = scope["execute"](prompt, context)
        except Exception as e:
            return {"error": f"Error calling execute(prompt, context): {str(e)}"}
    elif callable(scope.get("call_llm")):
        try:
            res = scope["call_llm"](prompt, context)
        except Exception as e:
            return {"error": f"Error calling call_llm(prompt, context): {str(e)}"}
    elif callable(scope.get("main")):
        try:
            res = scope["main"]()
        except Exception as e:
            return {"error": f"Error calling main(): {str(e)}"}
    elif captured_out:
        res = captured_out
    else:
        res = "Custom LLM code executed successfully (no output returned)."

    if isinstance(res, (dict, list)):
        try:
            res = json.dumps(res, indent=2)
        except Exception:
            res = str(res)
    else:
        res = str(res)

    return {"output": res}

class LLMActionRegistry:
    @staticmethod
    def execute_action(node_data: dict) -> dict:
        """
        Main routing function for LLM actions.
        If custom code toggle is enabled, routes to execute_custom_llm_code.
        Otherwise routes to the chosen provider.
        """
        if node_data.get("useCustomCode") or node_data.get("isCustomCode") or node_data.get("provider") == "custom":
            return execute_custom_llm_code(node_data)

        api_key = (node_data.get("apiKey") or node_data.get("upstreamApiKey") or "").strip()
        provider = (node_data.get("provider") or node_data.get("llmProvider") or "groq").lower()
        
        # If api_key is missing, fall back to environment variables or auto-fallback
        if not api_key:
            groq_env = os.environ.get("GROQ_API_KEY", "").strip()
            gemini_env = os.environ.get("GEMINI_API_KEY", "").strip()
            openai_env = os.environ.get("OPENAI_API_KEY", "").strip()
            if groq_env:
                api_key = groq_env
                provider = "groq"
            elif gemini_env:
                api_key = gemini_env
                provider = "gemini"
            elif openai_env:
                api_key = openai_env
                provider = "openai"
            node_data["apiKey"] = api_key
            node_data["provider"] = provider

        # Smart provider auto-detection from API key signature
        if api_key.startswith("gsk_") and provider != "groq":
            print(f"[LLM Registry] Detected Groq API key (gsk_...). Auto-routing provider from '{provider}' to 'groq'.")
            provider = "groq"
            node_data["provider"] = "groq"
        elif api_key.startswith("AIza") and provider != "gemini":
            print(f"[LLM Registry] Detected Google Gemini API key (AIza...). Auto-routing provider to 'gemini'.")
            provider = "gemini"
            node_data["provider"] = "gemini"
        elif api_key.startswith("sk-ant-") and provider != "claude":
            print(f"[LLM Registry] Detected Anthropic Claude API key (sk-ant-...). Auto-routing provider to 'claude'.")
            provider = "claude"
            node_data["provider"] = "claude"
        elif (api_key.startswith("nvapi-") or "nvidia" in provider) and provider != "nvidia":
            print(f"[LLM Registry] Detected NVIDIA NIM API key (nvapi-...). Auto-routing provider to 'nvidia'.")
            provider = "nvidia"
            node_data["provider"] = "nvidia"

        if provider == "openai":
            return execute_openai_call(node_data)
        elif provider == "nvidia":
            return execute_nvidia_call(node_data)
        elif provider == "gemini":
            return execute_gemini_call(node_data)
        elif provider == "groq":
            return execute_groq_call(node_data)
        elif provider == "claude":
            return execute_claude_call(node_data)
        elif provider == "azure":
            return execute_azure_call(node_data)
        elif provider == "bedrock":
            return execute_bedrock_call(node_data)
        else:
            raise ValueError(f"Unknown LLM provider: {provider}")
