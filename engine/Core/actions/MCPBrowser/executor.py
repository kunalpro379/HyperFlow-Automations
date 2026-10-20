import asyncio
import concurrent.futures
import json
import logging
import os
from typing import Dict, Any

from .llm_node import run_openai_with_mcp
import openai

logger = logging.getLogger("MCPBrowserExecutor")

import threading

# Dedicated background thread with persistent event loop for all browser MCP operations
_loop_thread = None
_dedicated_loop = None

def _get_dedicated_loop():
    global _loop_thread, _dedicated_loop
    if _dedicated_loop is None or _dedicated_loop.is_closed():
        _dedicated_loop = asyncio.new_event_loop()
        def _run_loop(loop):
            asyncio.set_event_loop(loop)
            loop.run_forever()
        _loop_thread = threading.Thread(target=_run_loop, args=(_dedicated_loop,), daemon=True, name="MCPBrowserLoopThread")
        _loop_thread.start()
    return _dedicated_loop

def _run_coroutine(coro):
    """Safely runs coroutine on the dedicated persistent loop thread so process pipes and sockets never break across calls."""
    loop = _get_dedicated_loop()
    future = asyncio.run_coroutine_threadsafe(coro, loop)
    return future.result()

class MCPBrowserExecutor:
    def __init__(self):
        pass

    def execute(self, node_data: Dict[str, Any]) -> Dict[str, Any]:
        payload = node_data.get("params", node_data)
        
        task = payload.get("task") or payload.get("prompt") or ""
        input_ctx = payload.get("inputContext", {}) or {}

        # 1. Resolve task from Context AI
        if not task and input_ctx:
            for candidate in ["agent_task", "task", "instruction", "prompt", "output"]:
                if candidate in input_ctx and isinstance(input_ctx[candidate], str) and input_ctx[candidate].strip():
                    task = input_ctx[candidate].strip()
                    break

            if not task:
                for k in reversed(list(input_ctx.keys())):
                    if not k.startswith("_"):
                        val = input_ctx[k]
                        if isinstance(val, str) and len(val) > 5:
                            task = val
                            break
                        elif isinstance(val, dict):
                            task = json.dumps(val)
                            break

        if not task:
            task = "The user has not provided a task description. Please use ask_human to ask what to do."

        # 2. Inherit Provider, Model, and API Key from Context AI, Mcp Config, or environment
        upstream_provider = (payload.get("llmProvider") or payload.get("upstreamProvider") or input_ctx.get("_upstream_provider") or "").lower()
        upstream_model = payload.get("model") or payload.get("upstreamModel") or input_ctx.get("_upstream_model") or ""
        upstream_key = payload.get("apiKey") or payload.get("upstreamApiKey") or input_ctx.get("_upstream_api_key") or ""

        api_key_override = payload.get("apiKey", "").strip() or upstream_key.strip()
        model_name = payload.get("model", "").strip() or upstream_model.strip()

        # Check other context keys if still missing
        if not api_key_override:
            for k in ["groq_api_key", "groqApiKey", "apiKey", "api_key", "gemini_api_key", "openai_api_key"]:
                if k in input_ctx and isinstance(input_ctx[k], str) and input_ctx[k].strip():
                    api_key_override = input_ctx[k].strip()
                    break

        if not model_name:
            for k in ["model", "model_name", "modelName"]:
                if k in input_ctx and isinstance(input_ctx[k], str) and input_ctx[k].strip():
                    model_name = input_ctx[k].strip()
                    break

        groq_env = os.environ.get("GROQ_API_KEY", "").strip()
        gemini_env = os.environ.get("GEMINI_API_KEY", "").strip()
        openai_env = os.environ.get("OPENAI_API_KEY", "").strip()
        nvidia_env = os.environ.get("NVIDIA_API_KEY", "").strip()

        is_nvidia = (
            upstream_provider == "nvidia" or
            (api_key_override and api_key_override.startswith("nvapi-")) or
            (model_name and ("stepfun" in model_name.lower() or "nvidia" in model_name.lower()))
        )

        is_groq = not is_nvidia and (
            upstream_provider == "groq" or
            (api_key_override and api_key_override.startswith("gsk_")) or
            (model_name and ("llama" in model_name.lower() or "mixtral" in model_name.lower() or "gemma" in model_name.lower() or "deepseek" in model_name.lower()))
        )

        is_gemini = not is_nvidia and not is_groq and (
            upstream_provider == "gemini" or
            (model_name and "gemini" in model_name.lower()) or
            (api_key_override and api_key_override.startswith("AIza")) or
            (gemini_env and not openai_env)
        )

        if is_nvidia:
            nvidia_key = api_key_override or nvidia_env or ""
            model_to_use = model_name or "stepfun-ai/step-5-preview"
            client = openai.OpenAI(
                api_key=nvidia_key,
                base_url="https://integrate.api.nvidia.com/v1"
            )
        elif is_groq:
            groq_key = api_key_override or groq_env or ""
            model_to_use = model_name or "openai/gpt-oss-20b"
            client = openai.OpenAI(
                api_key=groq_key,
                base_url="https://api.groq.com/openai/v1"
            )
        elif is_gemini:
            # Normalize model name for OpenAI endpoint:
            if not model_name or model_name in ("gemini-1.5-flash", "gemini-1.5-pro", "models/gemini-1.5-flash"):
                model_to_use = "gemini-flash-latest"
            elif model_name.startswith("models/"):
                model_to_use = model_name.replace("models/", "")
            else:
                model_to_use = model_name

            gemini_key = api_key_override or gemini_env or ""
            client = openai.OpenAI(
                api_key=gemini_key,
                base_url="https://generativelanguage.googleapis.com/v1beta/openai/"
            )
        else:
            openai_key = api_key_override or openai_env
            if openai_key and not openai_key.startswith("AIza"):
                client = openai.OpenAI(api_key=openai_key)
                model_to_use = model_name if model_name else "gpt-4o"
            else:
                # Fallback to Gemini with latest active model
                gemini_key = gemini_env or api_key_override or ""
                client = openai.OpenAI(
                    api_key=gemini_key,
                    base_url="https://generativelanguage.googleapis.com/v1beta/openai/"
                )
                model_to_use = "gemini-flash-latest"

        system_prompt = payload.get("systemPrompt") or (
            "You are an autonomous browser agent. You have access to browser automation tools via MCP. "
            "Accomplish the user's task step by step. Always verify your actions by looking at the page."
        )

        headless_val = payload.get("headless", False)
        if isinstance(headless_val, str):
            headless = headless_val.lower() in ("true", "1", "yes")
        elif isinstance(headless_val, bool):
            headless = headless_val
        else:
            headless = False

        provider_display = 'Groq' if is_groq else ('Gemini' if is_gemini else 'OpenAI')
        print(f"[MCP Browser Agent] Using Model: '{model_to_use}', Provider: {provider_display}, Headless: {headless}")
        print(f"[MCP Browser Agent] Ingested Task from Context AI: '{task[:80]}...'")

        # Memory: check if there are already extracted items or previous browser result in context
        previous_result = input_ctx.get("browser_result") or ""
        if previous_result and isinstance(previous_result, str) and len(previous_result.strip()) > 20:
            task += (
                f"\n\n[PERSISTENT AGENT MEMORY - PREVIOUSLY EXTRACTED ITEMS]:\n"
                f"You have ALREADY extracted the following products in a previous cycle:\n"
                f"{previous_result[:1500]}\n\n"
                f"INSTRUCTION: Do NOT duplicate or re-extract any items listed above! "
                f"Continue directly to the NEXT unextracted items (or next page/different items) and extract only new records."
            )

        try:
            result = _run_coroutine(run_openai_with_mcp(
                client=client,
                model=model_to_use,
                prompt=task,
                system_prompt=system_prompt,
                headless=headless
            ))
            return {"success": True, "output": result}
        except Exception as e:
            logger.error(f"Error executing MCP Browser Agent: {str(e)}", exc_info=True)
            return {"success": False, "error": str(e)}

def execute(node_data: Dict[str, Any]) -> Dict[str, Any]:
    executor = MCPBrowserExecutor()
    return executor.execute(node_data)
