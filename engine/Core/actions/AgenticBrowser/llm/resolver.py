"""
Agentic Browser LLM Resolver
Dynamically resolves chat-model clients (Gemini, OpenAI, Anthropic, Groq, Ollama)
from node payload or environment — no hardcoded credentials or model names.
"""
import logging
import os
from typing import Any, Tuple

logger = logging.getLogger("AgenticBrowser.LLMResolver")


class LLMResolver:
    """Builds a LangChain chat client from request context or env vars."""

    @staticmethod
    def _first(*values: Any) -> str:
        for v in values:
            if v is not None and str(v).strip():
                return str(v).strip()
        return ""

    def resolve(self, payload: dict) -> Tuple[Any, bool]:
        """
        Returns (llm_client, use_vision_safe_flag).
        The bool is True when the provider is Gemini (vision disabled downstream).
        """
        input_ctx = payload.get("inputContext", {}) or {}

        api_key = self._first(
            payload.get("apiKey"),
            payload.get("upstreamApiKey"),
            input_ctx.get("apiKey"),
            input_ctx.get("openai_api_key"),
            input_ctx.get("gemini_api_key"),
            os.environ.get("OPENAI_API_KEY"),
            os.environ.get("GEMINI_API_KEY"),
            os.environ.get("GROQ_API_KEY"),
            os.environ.get("ANTHROPIC_API_KEY"),
        )

        model_name = self._first(
            payload.get("model"),
            payload.get("upstreamModel"),
            input_ctx.get("model"),
            os.environ.get("LLM_MODEL"),
        )

        provider = self._first(
            payload.get("provider"),
            payload.get("llmProvider"),
            input_ctx.get("_upstream_provider"),
        ).lower()

        is_gemini = (
            provider == "gemini"
            or model_name.lower().startswith("gemini")
            or api_key.startswith("AIza")
        )
        is_anthropic = (
            provider == "anthropic"
            or "claude" in model_name.lower()
            or api_key.startswith("sk-ant-")
        )

        if is_gemini:
            from langchain_google_genai import ChatGoogleGenerativeAI
            m = model_name if "gemini" in model_name else "gemini-1.5-flash"
            llm = ChatGoogleGenerativeAI(
                model=m, temperature=0.1,
                api_key=api_key or os.environ.get("GEMINI_API_KEY"))
            try:
                object.__setattr__(llm, "provider", "google")
            except Exception:
                pass
            return llm, True

        if is_anthropic:
            from langchain_anthropic import ChatAnthropic
            m = model_name if "claude" in model_name else "claude-3-5-sonnet-20241022"
            llm = ChatAnthropic(
                model=m, temperature=0.1,
                api_key=api_key or os.environ.get("ANTHROPIC_API_KEY"))
            return llm, False

        # OpenAI / compatible (Groq, Ollama, DeepSeek, local)
        from langchain_openai import ChatOpenAI
        base_url = payload.get("baseUrl") or os.environ.get("OPENAI_BASE_URL") or None
        m = model_name or "gpt-4o"
        llm = ChatOpenAI(
            model=m, temperature=0.1,
            api_key=api_key or os.environ.get("OPENAI_API_KEY", "no-key"),
            base_url=base_url)
        return llm, False
