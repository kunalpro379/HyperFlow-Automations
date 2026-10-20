"""
Helper module for executing LLM calls across LangGraph workflow nodes.
Supports OpenAI, Google Gemini, Anthropic, and Groq with automatic fallback to environment variables.
"""
import os
import json
from typing import Dict, Any, Optional

def get_llm_client(data: Dict[str, Any]):
    api_key = data.get("apiKey", "").strip()
    provider = data.get("provider", "").lower().strip()
    model = data.get("model", "").strip()
    temperature = float(data.get("temperature", 0.1))

    # Auto-detect provider if not explicitly given
    if not provider:
        if api_key.startswith("nvapi-") or os.environ.get("NVIDIA_API_KEY"):
            provider = "nvidia"
        elif api_key.startswith("AIza") or os.environ.get("GEMINI_API_KEY"):
            provider = "gemini"
        elif api_key.startswith("sk-ant") or os.environ.get("ANTHROPIC_API_KEY"):
            provider = "anthropic"
        elif api_key.startswith("gsk_") or os.environ.get("GROQ_API_KEY"):
            provider = "groq"
        else:
            provider = "openai"

    if provider in ("gemini", "google"):
        key = api_key or os.environ.get("GEMINI_API_KEY", "")
        if not key:
            raise ValueError("Gemini API key is required. Set GEMINI_API_KEY or provide in node.")
        from langchain_google_genai import ChatGoogleGenerativeAI
        m = model if ("gemini" in model.lower()) else "gemini-1.5-flash"
        return ChatGoogleGenerativeAI(model=m, google_api_key=key, temperature=temperature)

    elif provider in ("anthropic", "claude"):
        key = api_key or os.environ.get("ANTHROPIC_API_KEY", "")
        if not key:
            raise ValueError("Anthropic API key is required. Set ANTHROPIC_API_KEY or provide in node.")
        from langchain_anthropic import ChatAnthropic
        m = model if ("claude" in model.lower()) else "claude-3-5-sonnet-20241022"
        return ChatAnthropic(model=m, api_key=key, temperature=temperature)

    elif provider == "groq":
        key = api_key or os.environ.get("GROQ_API_KEY", "")
        if not key:
            raise ValueError("Groq API key is required. Set GROQ_API_KEY or provide in node.")
        from langchain_groq import ChatGroq
        m = model or "openai/gpt-oss-20b"
        return ChatGroq(model=m, api_key=key, temperature=temperature)

    elif provider == "nvidia":
        key = api_key or os.environ.get("NVIDIA_API_KEY", "")
        if not key:
            raise ValueError("NVIDIA API key is required. Set NVIDIA_API_KEY or provide in node.")
        from langchain_openai import ChatOpenAI
        m = model or "stepfun-ai/step-5-preview"
        return ChatOpenAI(
            model=m,
            api_key=key,
            base_url="https://integrate.api.nvidia.com/v1",
            temperature=temperature
        )

    else: # openai
        key = api_key or os.environ.get("OPENAI_API_KEY", "")
        if not key:
            raise ValueError("OpenAI API key is required. Set OPENAI_API_KEY or provide in node.")
        from langchain_openai import ChatOpenAI
        m = model if ("gpt" in model.lower() or "o3" in model.lower()) else "gpt-4o"
        return ChatOpenAI(model=m, api_key=key, temperature=temperature)

def call_llm(
    prompt: str,
    system_prompt: str = "You are a helpful assistant.",
    data: Optional[Dict[str, Any]] = None
) -> str:
    from langchain_core.messages import SystemMessage, HumanMessage
    llm = get_llm_client(data or {})
    messages = [
        SystemMessage(content=system_prompt),
        HumanMessage(content=prompt)
    ]
    response = llm.invoke(messages)
    return response.content if hasattr(response, "content") else str(response)
