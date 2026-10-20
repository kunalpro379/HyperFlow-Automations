"""
LLM Router: Abstracts LLM providers (Gemini, OpenAI, etc.)
Allows switching providers without changing core logic.
"""

import asyncio
import logging
from typing import Any, Dict, Optional

from ..core.config import Settings
from ..core.exceptions import LLMError

logger = logging.getLogger(__name__)


class LLMProvider:
    """Base class for LLM providers"""

    def __init__(self, config: Dict[str, Any]):
        self.config = config
        self.model = config.get("model")
        self.temperature = config.get("temperature", 0.3)
        self.max_tokens = config.get("max_tokens", 4096)

    async def generate(self, prompt: str, max_tokens: Optional[int] = None, **kwargs) -> str:
        """Generate text completion"""
        raise NotImplementedError

    async def parse_json(self, prompt: str) -> Dict[str, Any]:
        """Generate JSON response"""
        raise NotImplementedError

    async def stream_generate(self, prompt: str, **kwargs):
        """Stream text generation"""
        raise NotImplementedError


class GeminiProvider(LLMProvider):
    """Google Gemini API provider"""

    def __init__(self, config: Dict[str, Any]):
        super().__init__(config)
        self.api_key = config.get("api_key")
        if not self.api_key:
            raise LLMError("Gemini API key not provided", provider="gemini")

        try:
            import google.generativeai as genai
            genai.configure(api_key=self.api_key)
            self.client = genai
        except ImportError:
            raise LLMError("google-generativeai not installed", provider="gemini")

    async def generate(self, prompt: str, max_tokens: Optional[int] = None, **kwargs) -> str:
        """Generate completion using Gemini"""
        try:
            model = self.client.GenerativeModel(self.model)
            
            response = await model.generate_content_async(
                prompt,
                generation_config={
                    "temperature": self.temperature,
                    "max_output_tokens": max_tokens or self.max_tokens,
                }
            )
            
            return response.text

        except Exception as e:
            logger.error(f"Gemini generation failed: {e}")
            raise LLMError(f"Generation failed: {e}", provider="gemini")

    async def parse_json(self, prompt: str) -> Dict[str, Any]:
        """Generate JSON from Gemini"""
        json_prompt = f"{prompt}\n\nRespond ONLY with valid JSON, no markdown formatting."
        response = await self.generate(json_prompt)
        
        try:
            import json
            import re
            cleaned = response.strip()
            if cleaned.startswith("```"):
                cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
                cleaned = re.sub(r"\s*```$", "", cleaned)
            match = re.search(r"(\{.*\})", cleaned, re.DOTALL)
            if match:
                cleaned = match.group(1)
            return json.loads(cleaned)
        except Exception as e:
            logger.warning(f"JSON parsing failed on raw response: '{response}'. Error: {e}")
            # Graceful fallback structure for action execution - maintain current page context without navigating to Google
            return {"category": "browser", "action": "scroll", "target": "", "value": "200", "explanation": "Maintaining current page context while recovering", "verified": True}



class OpenAICompatibleProvider(LLMProvider):
    """OpenAI-compatible API provider"""

    def __init__(self, config: Dict[str, Any]):
        super().__init__(config)
        self.api_key = config.get("api_key")
        self.base_url = config.get("base_url", "https://api.openai.com/v1")

        try:
            from openai import AsyncOpenAI
            self.client = AsyncOpenAI(
                api_key=self.api_key,
                base_url=self.base_url,
            )
        except ImportError:
            raise LLMError("openai not installed", provider="openai_compatible")

    async def generate(self, prompt: str, max_tokens: Optional[int] = None, **kwargs) -> str:
        """Generate completion using OpenAI-compatible API"""
        try:
            response = await self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": "You are a helpful automation assistant."},
                    {"role": "user", "content": prompt},
                ],
                temperature=self.temperature,
                max_tokens=max_tokens or self.max_tokens,
            )
            
            return response.choices[0].message.content

        except Exception as e:
            logger.error(f"OpenAI generation failed: {e}")
            raise LLMError(f"Generation failed: {e}", provider="openai_compatible")

    async def parse_json(self, prompt: str) -> Dict[str, Any]:
        """Generate JSON from OpenAI-compatible API"""
        json_prompt = f"{prompt}\n\nRespond ONLY with valid JSON, no markdown formatting."
        response = await self.generate(json_prompt)
        
        try:
            import json
            import re
            cleaned = response.strip()
            if cleaned.startswith("```"):
                cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
                cleaned = re.sub(r"\s*```$", "", cleaned)
            match = re.search(r"(\{.*\})", cleaned, re.DOTALL)
            if match:
                cleaned = match.group(1)
            return json.loads(cleaned)
        except Exception as e:
            logger.error(f"JSON parsing failed: {e}")
            raise LLMError(f"Failed to parse JSON response: {e}", provider="openai_compatible")


class NvidiaProvider(LLMProvider):
    """NVIDIA API provider (DeepSeek / Llama via OpenAI client)"""

    def __init__(self, config: Dict[str, Any]):
        super().__init__(config)
        import os
        self.api_key = (
            config.get("nvidia_api_key")
            or config.get("api_key")
            or os.environ.get("NVIDIA_API_KEY")
        )
        self.base_url = (
            config.get("nvidia_base_url")
            or config.get("base_url")
            or "https://integrate.api.nvidia.com/v1"
        )
        self.model = (
            config.get("nvidia_model")
            or config.get("model")
            or "meta/llama-3.2-11b-vision-instruct"
        )
        self.fallback_provider = config.get("fallback_provider")

        self.client = None
        if self.api_key:
            try:
                from openai import AsyncOpenAI
                self.client = AsyncOpenAI(
                    api_key=self.api_key,
                    base_url=self.base_url,
                    timeout=15.0,
                )
            except ImportError:
                raise LLMError("openai package not installed", provider="nvidia")

    def _has_valid_key(self) -> bool:
        if not self.api_key:
            return False
        clean = self.api_key.strip()
        if clean.startswith("${") or clean.startswith("$"):
            return False
        return not (clean.startswith("your_") or "placeholder" in clean.lower() or len(clean) < 15)

    async def generate(self, prompt: str, max_tokens: Optional[int] = None, **kwargs) -> str:
        """Generate completion using NVIDIA DeepSeek with seamless fallback"""
        if not self._has_valid_key():
            if self.fallback_provider:
                logger.info("NVIDIA_API_KEY is not configured or invalid. Using fallback provider...")
                return await self.fallback_provider.generate(prompt, max_tokens=max_tokens, **kwargs)
            raise LLMError("NVIDIA API key not configured", provider="nvidia")

        try:
            if not self.client:
                from openai import AsyncOpenAI
                self.client = AsyncOpenAI(api_key=self.api_key, base_url=self.base_url, timeout=15.0)

            coro = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": "You are an autonomous AI computer use and web automation assistant. Always respond concisely and accurately."},
                    {"role": "user", "content": prompt},
                ],
                temperature=self.temperature,
                max_tokens=max_tokens or self.max_tokens,
            )
            response = await asyncio.wait_for(coro, timeout=12.0)
            return response.choices[0].message.content or ""
        except Exception as e:
            if self.fallback_provider:
                logger.warning(f"NVIDIA API failed ({e}). Auto-falling back to Gemini...")
                try:
                    return await self.fallback_provider.generate(prompt, max_tokens=max_tokens, **kwargs)
                except Exception as fb_err:
                    logger.warning(f"Fallback generate failed: {fb_err}. Returning fallback plan.")
                    return "1. Open browser\n2. Navigate to requested site\n3. Execute actions"
            logger.error(f"NVIDIA DeepSeek generation failed: {e}")
            raise LLMError(f"NVIDIA generation failed: {e}", provider="nvidia")

    async def parse_json(self, prompt: str) -> Dict[str, Any]:
        """Generate JSON response from NVIDIA DeepSeek with seamless fallback"""
        if not self._has_valid_key():
            if self.fallback_provider:
                return await self.fallback_provider.parse_json(prompt)
            raise LLMError("NVIDIA API key not configured", provider="nvidia")

        response = ""
        try:
            json_prompt = f"{prompt}\n\nCRITICAL: Respond ONLY with a valid JSON object. Do not include markdown codeblocks or explanation."
            response = await self.generate(json_prompt)
            import json
            import re
            cleaned = response.strip()
            if cleaned.startswith("```"):
                cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
                cleaned = re.sub(r"\s*```$", "", cleaned)
            match = re.search(r"(\{.*\})", cleaned, re.DOTALL)
            if match:
                cleaned = match.group(1)
            return json.loads(cleaned)
        except Exception as e:
            if self.fallback_provider:
                logger.warning(f"NVIDIA JSON failed ({e}). Auto-falling back to Gemini...")
                try:
                    return await self.fallback_provider.parse_json(prompt)
                except Exception as fb_err:
                    logger.warning(f"Fallback provider failed: {fb_err}. Returning safe default action.")
            logger.warning(f"NVIDIA JSON parsing failed: {e}")
            return {"category": "browser", "action": "scroll", "target": "", "value": "200", "explanation": "Maintaining current page context while recovering", "verified": True}


class GroqProvider(LLMProvider):
    """Groq API provider for ultra-fast, decisive model inference"""

    def __init__(self, config: Dict[str, Any]):
        super().__init__(config)
        import os
        self.api_key = (
            config.get("groq_api_key")
            or config.get("api_key")
            or os.environ.get("GROQ_API_KEY")
            or ""
        )
        self.model = (
            config.get("groq_model")
            or config.get("model")
            or "openai/gpt-oss-20b"
        )
        self.client = None
        if self.api_key:
            try:
                from groq import AsyncGroq
                self.client = AsyncGroq(api_key=self.api_key, timeout=20.0)
            except ImportError:
                raise LLMError("groq package not installed", provider="groq")

    def _has_valid_key(self) -> bool:
        if not self.api_key:
            return False
        clean = self.api_key.strip()
        return not (clean.startswith("your_") or "placeholder" in clean.lower() or len(clean) < 15)

    def _extract_failed_generation(self, err_obj: Any) -> Optional[Dict[str, Any]]:
        """Extract tool call payload from Groq failed_generation error"""
        import json
        import re

        # Check error body dict first
        body = getattr(err_obj, "body", None)
        if isinstance(body, dict):
            raw_fg = body.get("error", {}).get("failed_generation")
            if raw_fg:
                try:
                    return json.loads(raw_fg) if isinstance(raw_fg, str) else raw_fg
                except Exception:
                    pass

        err_str = str(err_obj)
        if "failed_generation" in err_str:
            # Match JSON object after failed_generation
            fg_idx = err_str.find("failed_generation")
            sub = err_str[fg_idx:]
            # Look for opening brace
            brace_start = sub.find("{")
            if brace_start != -1:
                # Find matching or closing brace
                brace_end = sub.rfind("}")
                if brace_end > brace_start:
                    candidate = sub[brace_start:brace_end + 1].replace("\\'", "'").replace('\\"', '"')
                    try:
                        return json.loads(candidate)
                    except Exception:
                        for sfx in ["}", '"}', '"}}']:
                            try:
                                return json.loads(candidate + sfx)
                            except Exception:
                                pass
                        # Regex extraction
                        act_m = re.search(r'["\'](?:name|action)["\']\s*:\s*["\']([^"\']+)["\']', candidate)
                        url_m = re.search(r'["\'](?:url|target|query|selector)["\']\s*:\s*["\']([^"\']+)["\']', candidate)
                        val_m = re.search(r'["\'](?:value|text)["\']\s*:\s*["\']([^"\']+)["\']', candidate)
                        if act_m or url_m:
                            return {
                                "name": act_m.group(1) if act_m else "scroll",
                                "arguments": {
                                    "target": url_m.group(1) if url_m else "",
                                    "url": url_m.group(1) if url_m else "",
                                    "value": val_m.group(1) if val_m else "",
                                }
                            }
        return None

    def _normalize_action(self, parsed: Dict[str, Any]) -> Dict[str, Any]:
        """Normalize tool call or JSON action into unified agent format"""
        act_name = str(parsed.get("action") or parsed.get("name") or "scroll")
        args = parsed.get("arguments", {}) if isinstance(parsed.get("arguments"), dict) else {}
        
        # Clean action name (e.g. browser_navigate -> navigate, browser.click -> click)
        if "." in act_name:
            action = act_name.split(".")[-1]
        elif act_name.startswith("browser_"):
            action = act_name.replace("browser_", "")
        else:
            action = act_name

        target = str(
            args.get("target")
            or args.get("selector")
            or args.get("url")
            or args.get("query")
            or parsed.get("target")
            or ""
        )
        value = str(
            args.get("value")
            or args.get("text")
            or parsed.get("value")
            or ""
        )
        explanation = str(
            args.get("explanation")
            or parsed.get("explanation")
            or f"Execute {action}"
        )
        return {
            "category": "browser",
            "action": action,
            "target": target,
            "value": value,
            "explanation": explanation,
            "verified": True,
        }

    async def generate(self, prompt: str, max_tokens: Optional[int] = None, json_mode: bool = False, **kwargs) -> str:
        """Generate completion using Groq"""
        if not self._has_valid_key():
            raise LLMError("Groq API key not configured", provider="groq")

        try:
            if not self.client:
                from groq import AsyncGroq
                self.client = AsyncGroq(api_key=self.api_key, timeout=20.0)

            call_kwargs: Dict[str, Any] = {
                "model": self.model,
                "messages": [
                    {
                        "role": "system",
                        "content": (
                            "You are a decisive, autonomous web and computer automation agent. "
                            "Take decisive concrete actions (navigate, search, click, type, extract, finish). "
                            "Do not ask the human questions unless strictly necessary for 2FA or payment OTP."
                        ),
                    },
                    {"role": "user", "content": prompt},
                ],
                "temperature": self.temperature or 0.2,
                "max_tokens": max_tokens or self.max_tokens or 2048,
            }
            if json_mode:
                call_kwargs["response_format"] = {"type": "json_object"}

            response = await self.client.chat.completions.create(**call_kwargs)
            return response.choices[0].message.content or ""
        except Exception as e:
            fg_data = self._extract_failed_generation(e)
            if fg_data:
                import json
                logger.info(f"Recovered valid tool call from Groq failed_generation: {fg_data}")
                return json.dumps(fg_data)
            logger.error(f"Groq generation failed: {e}")
            raise LLMError(f"Groq generation failed: {e}", provider="groq")

    async def parse_json(self, prompt: str) -> Dict[str, Any]:
        """Generate and parse JSON response from Groq with resilient error recovery"""
        json_prompt = (
            f"{prompt}\n\nCRITICAL: Respond ONLY with a valid JSON object matching the required format. "
            "Do NOT include markdown backticks or commentary outside JSON."
        )
        try:
            response = await self.generate(json_prompt, json_mode=True)
            import json
            import re
            cleaned = response.strip()
            if cleaned.startswith("```"):
                cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
                cleaned = re.sub(r"\s*```$", "", cleaned)
            match = re.search(r"(\{.*\})", cleaned, re.DOTALL)
            if match:
                cleaned = match.group(1)
            parsed = json.loads(cleaned)
            return self._normalize_action(parsed)
        except Exception as e:
            # Check if exception has failed_generation
            fg_data = self._extract_failed_generation(e)
            if fg_data:
                logger.info(f"Successfully rescued Groq action from tool call error: {fg_data}")
                return self._normalize_action(fg_data)

            logger.warning(f"Groq JSON parsing error: {e}. Recovering with safe in-place scroll (maintaining page).")
            # Stay on the current page with a small scroll; never kick user out to Google!
            return {"category": "browser", "action": "scroll", "target": "", "value": "200", "explanation": "Maintaining current page context while recovering", "verified": True}


class OpenRouterProvider(LLMProvider):
    """OpenRouter API provider (Priority 1) with reasoning & fast vision/chat support"""

    def __init__(self, config: Dict[str, Any]):
        super().__init__(config)
        import os
        self.api_key = (
            config.get("openrouter_api_key")
            or os.environ.get("OPENROUTER_API_KEY")
            or ""
        )
        self.base_url = (
            config.get("openrouter_base_url")
            or os.environ.get("OPENROUTER_BASE_URL")
            or "https://openrouter.ai/api/v1"
        )
        self.model = (
            config.get("openrouter_model")
            or config.get("model")
            or "nvidia/nemotron-3.5-lightning:free"
        )
        self.client = None
        if self.api_key:
            try:
                from openai import AsyncOpenAI
                self.client = AsyncOpenAI(
                    api_key=self.api_key,
                    base_url=self.base_url,
                    timeout=25.0,
                )
            except ImportError:
                raise LLMError("openai package not installed for openrouter", provider="openrouter")

    def _has_valid_key(self) -> bool:
        if not self.api_key:
            return False
        clean = self.api_key.strip()
        return not (clean.startswith("your_") or "placeholder" in clean.lower() or len(clean) < 15)

    async def generate(self, prompt: str, max_tokens: Optional[int] = None, **kwargs) -> str:
        """Generate completion using OpenRouter"""
        if not self._has_valid_key():
            raise LLMError("OpenRouter API key not configured", provider="openrouter")

        try:
            if not self.client:
                from openai import AsyncOpenAI
                self.client = AsyncOpenAI(api_key=self.api_key, base_url=self.base_url, timeout=25.0)

            response = await self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "You are a decisive, autonomous web and computer automation agent. "
                            "Take decisive concrete actions (navigate, search, click, type, extract, finish). "
                            "Never hesitate or ask redundant questions unless required for authentication."
                        ),
                    },
                    {"role": "user", "content": prompt},
                ],
                temperature=self.temperature or 0.2,
                max_tokens=max_tokens or self.max_tokens or 2048,
            )
            return response.choices[0].message.content or ""
        except Exception as e:
            if hasattr(self, "fallback_provider") and self.fallback_provider:
                logger.warning(f"OpenRouter generation failed: {e}. Auto-falling back to Groq...")
                try:
                    return await self.fallback_provider.generate(prompt, max_tokens=max_tokens, **kwargs)
                except Exception as fb_err:
                    logger.warning(f"Fallback generation failed: {fb_err}")
            logger.error(f"OpenRouter generation failed: {e}")
            raise LLMError(f"OpenRouter generation failed: {e}", provider="openrouter")

    async def parse_json(self, prompt: str) -> Dict[str, Any]:
        """Generate and parse JSON response from OpenRouter with seamless fallback"""
        json_prompt = (
            f"{prompt}\n\nCRITICAL: Respond ONLY with a valid JSON object matching the required format. "
            "Do NOT include markdown backticks or commentary outside JSON."
        )
        try:
            response = await self.generate(json_prompt)
            import json
            import re
            cleaned = response.strip()
            if cleaned.startswith("```"):
                cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
                cleaned = re.sub(r"\s*```$", "", cleaned)
            match = re.search(r"(\{.*\})", cleaned, re.DOTALL)
            if match:
                cleaned = match.group(1)
            return json.loads(cleaned)
        except Exception as e:
            if hasattr(self, "fallback_provider") and self.fallback_provider:
                logger.warning(f"OpenRouter JSON parsing error: {e}. Auto-falling back to Groq...")
                try:
                    return await self.fallback_provider.parse_json(prompt)
                except Exception as fb_err:
                    logger.warning(f"Fallback parse_json failed: {fb_err}")
            logger.warning(f"OpenRouter JSON parsing error: {e}. Recovering with safe in-place action.")
            return {"category": "browser", "action": "scroll", "target": "", "value": "200", "explanation": "Maintaining current page context while recovering", "verified": True}


class LLMRouter:
    """Routes to appropriate LLM provider with automatic fallback"""

    def __init__(self, settings: Settings):
        self.settings = settings
        self.providers: Dict[str, LLMProvider] = {}
        self._initialize_providers()

    def _initialize_providers(self) -> None:
        """Initialize configured LLM providers"""
        config = self.settings.llm
        import os

        # 1. Initialize OpenRouter provider (PRIORITY 1)
        openrouter_key = (
            os.environ.get("OPENROUTER_API_KEY")
            or config.dict().get("openrouter_api_key")
            or ""
        )
        openrouter_cfg = config.dict()
        openrouter_cfg["api_key"] = openrouter_key
        openrouter_cfg["openrouter_api_key"] = openrouter_key
        openrouter_cfg["model"] = openrouter_cfg.get("openrouter_model") or "nvidia/nemotron-3.5-lightning:free"
        try:
            self.providers["openrouter"] = OpenRouterProvider(openrouter_cfg)
            logger.info(f"Initialized OpenRouter provider [Model: {self.providers['openrouter'].model}]")
        except Exception as e:
            logger.warning(f"OpenRouter provider initialization failed: {e}")

        # 2. Initialize Groq provider
        groq_key = (
            os.environ.get("GROQ_API_KEY")
            or config.dict().get("groq_api_key")
            or ""
        )
        groq_cfg = config.dict()
        groq_cfg["api_key"] = groq_key
        groq_cfg["groq_api_key"] = groq_key
        groq_cfg["model"] = groq_cfg.get("groq_model") or "openai/gpt-oss-20b"
        try:
            self.providers["groq"] = GroqProvider(groq_cfg)
            logger.info(f"Initialized Groq provider [Model: {self.providers['groq'].model}]")
            if "openrouter" in self.providers:
                self.providers["openrouter"].fallback_provider = self.providers["groq"]
        except Exception as e:
            logger.warning(f"Groq provider initialization failed: {e}")

        # 3. Initialize NVIDIA provider
        nvidia_key = (
            os.environ.get("NVIDIA_API_KEY")
            or config.dict().get("nvidia_api_key")
            or ""
        )
        if isinstance(nvidia_key, str) and (nvidia_key.startswith("${") or "placeholder" in nvidia_key.lower()):
            nvidia_key = os.environ.get("NVIDIA_API_KEY", "")
        nvidia_cfg = config.dict()
        if nvidia_key:
            nvidia_cfg["api_key"] = nvidia_key
            nvidia_cfg["nvidia_api_key"] = nvidia_key
        try:
            self.providers["nvidia"] = NvidiaProvider(nvidia_cfg)
            logger.info(f"Initialized NVIDIA provider [Model: {self.providers['nvidia'].model}]")
        except Exception as e:
            logger.warning(f"NVIDIA provider initialization: {e}")

        # 4. Initialize Gemini provider (kept intact as requested)
        gemini_cfg = config.dict()
        gemini_cfg["api_key"] = (
            gemini_cfg.get("gemini_api_key")
            or gemini_cfg.get("api_key")
            or os.environ.get("GEMINI_API_KEY")
            or ""
        )
        gemini_cfg["model"] = gemini_cfg.get("gemini_model") or "gemini-2.5-flash"
        try:
            self.providers["gemini"] = GeminiProvider(gemini_cfg)
            logger.info("Initialized Gemini provider (kept as backup)")
        except Exception as e:
            logger.warning(f"Gemini provider initialization skipped: {e}")

        # 5. Initialize OpenAI-compatible if configured
        if config.provider == "openai_compatible":
            try:
                self.providers["openai_compatible"] = OpenAICompatibleProvider(config.dict())
                logger.info("Initialized OpenAI-compatible provider")
            except Exception as e:
                logger.warning(f"OpenAI-compatible initialization failed: {e}")

        # 6. Resolve Active Primary Provider: Groq is Priority 1!
        has_real_groq = (
            "groq" in self.providers
            and getattr(self.providers["groq"], "_has_valid_key", lambda: False)()
        )
        has_real_openrouter = (
            "openrouter" in self.providers
            and getattr(self.providers["openrouter"], "_has_valid_key", lambda: False)()
        )

        # Check explicit setting first or Groq priority
        if (config.provider == "groq" or os.environ.get("LLM_PROVIDER") == "groq" or has_real_groq) and has_real_groq:
            self.providers["primary"] = self.providers["groq"]
            logger.info(f"[ACTIVE LLM] Priority 1 primary provider set to: GROQ ({self.providers['groq'].model})")
        elif has_real_openrouter:
            self.providers["primary"] = self.providers["openrouter"]
            logger.info(f"[ACTIVE LLM] Priority 1 primary provider set to: OpenRouter ({self.providers['openrouter'].model})")
        elif "nvidia" in self.providers and getattr(self.providers["nvidia"], "_has_valid_key", lambda: False)():
            self.providers["primary"] = self.providers["nvidia"]
            logger.info("[ACTIVE LLM] Primary provider set to: NVIDIA")
        elif "gemini" in self.providers:
            self.providers["primary"] = self.providers["gemini"]
            logger.info("[ACTIVE LLM] Primary provider set to: Gemini")

        # 7. Fallback provider chain
        if "openrouter" in self.providers and self.providers.get("primary") != self.providers["openrouter"]:
            self.providers["fallback"] = self.providers["openrouter"]
        elif "groq" in self.providers and self.providers.get("primary") != self.providers["groq"]:
            self.providers["fallback"] = self.providers["groq"]
        elif "nvidia" in self.providers and self.providers.get("primary") != self.providers["nvidia"]:
            self.providers["fallback"] = self.providers["nvidia"]
        elif "gemini" in self.providers and self.providers.get("primary") != self.providers["gemini"]:
            self.providers["fallback"] = self.providers["gemini"]

    async def get_provider(self, user_id: str = None) -> LLMProvider:
        """Get the active LLM provider"""
        primary = self.providers.get("primary")
        if primary:
            return primary
        for k in ["openrouter", "groq", "nvidia", "gemini", "fallback"]:
            if k in self.providers:
                return self.providers[k]
        raise LLMError("No LLM provider configured")

    async def generate(self, prompt: str, user_id: str = None, **kwargs) -> str:
        """Generate completion with auto-fallback support"""
        try:
            provider = await self.get_provider(user_id)
            return await provider.generate(prompt, **kwargs)
        except Exception as e:
            fallback = self.providers.get("fallback")
            if fallback and fallback != self.providers.get("primary"):
                logger.warning(f"Primary LLM failed: {e}. Auto-switching to fallback provider...")
                return await fallback.generate(prompt, **kwargs)
            raise

    async def parse_json(self, prompt: str, user_id: str = None) -> Dict[str, Any]:
        """Parse JSON response with auto-fallback support"""
        try:
            provider = await self.get_provider(user_id)
            return await provider.parse_json(prompt)
        except Exception as e:
            fallback = self.providers.get("fallback")
            if fallback and fallback != self.providers.get("primary"):
                logger.warning(f"Primary LLM JSON failed: {e}. Auto-switching to fallback provider...")
                return await fallback.parse_json(prompt)
            raise
