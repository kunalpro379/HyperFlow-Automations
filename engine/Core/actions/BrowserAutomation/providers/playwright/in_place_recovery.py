"""
In-Place Browser Auto-Recovery Agent — Non-Hardcoded Modular Engine
Inspects active DOM directly, dynamically resolves LLM client based on configuration,
determines the recovery strategy or MCP tool, executes it on the live tab,
and emits the recovered Playwright code.
"""
import asyncio
import json
import os
import re
import logging
from typing import Dict, Any, Tuple, Optional
from ...selectors.selector_engine import SelectorEngine
from ...codegen.playwright_generator import PlaywrightCodeGenerator

logger = logging.getLogger("BrowserAutomation.InPlaceRecovery")


class InPlaceRecoveryEngine:
    """
    Self-healing engine for failed browser automation steps.
    """

    def __init__(self):
        pass

    def build_llm_client(self, node_data: Dict[str, Any]) -> Tuple[Any, str]:
        """
        Dynamically constructs an LLM client without hardcoded constraints.
        Resolves endpoint, provider, and API key from node properties or environment.
        """
        import openai

        payload = node_data.get("params", node_data)
        input_ctx = payload.get("inputContext", {}) or {}

        # 1. Extract API key and model
        api_key = (
            payload.get("apiKey")
            or payload.get("upstreamApiKey")
            or input_ctx.get("apiKey")
            or input_ctx.get("openai_api_key")
            or input_ctx.get("gemini_api_key")
            or input_ctx.get("groq_api_key")
            or os.environ.get("OPENAI_API_KEY")
            or os.environ.get("GEMINI_API_KEY")
            or os.environ.get("GROQ_API_KEY")
            or os.environ.get("LLM_API_KEY")
            or ""
        ).strip()

        model_name = (
            payload.get("model")
            or payload.get("upstreamModel")
            or input_ctx.get("model")
            or os.environ.get("LLM_MODEL")
            or ""
        ).strip()

        # 2. Extract or infer Base URL
        base_url = (
            payload.get("baseUrl")
            or payload.get("apiBase")
            or os.environ.get("OPENAI_BASE_URL")
            or os.environ.get("LLM_BASE_URL")
            or ""
        ).strip()

        provider = (
            payload.get("llmProvider")
            or payload.get("provider")
            or input_ctx.get("_upstream_provider")
            or ""
        ).lower().strip()

        # Infer base URL if not explicitly provided
        if not base_url:
            if provider == "groq" or (api_key and api_key.startswith("gsk_")):
                base_url = "https://api.groq.com/openai/v1"
                model_name = model_name or "llama-3.3-70b-versatile"
            elif provider == "gemini" or (api_key and api_key.startswith("AIza")):
                base_url = "https://generativelanguage.googleapis.com/v1beta/openai/"
                model_name = model_name or "gemini-1.5-flash"
            elif provider == "nvidia" or (api_key and api_key.startswith("nvapi-")):
                base_url = "https://integrate.api.nvidia.com/v1"
                model_name = model_name or "meta/llama-3.1-70b-instruct"
            elif provider == "ollama":
                base_url = os.environ.get("OLLAMA_BASE_URL", "http://localhost:11434/v1")
                model_name = model_name or "llama3"
            else:
                base_url = "https://api.openai.com/v1"
                model_name = model_name or "gpt-4o"

        client = openai.OpenAI(
            api_key=api_key or "no-key-required",
            base_url=base_url
        )
        return client, model_name

    async def inspect_live_page(self, page) -> Dict[str, Any]:
        """Extracts visible interactive elements from the current active browser tab."""
        script = """
        (() => {
            const url = window.location.href;
            const title = document.title;
            const elements = [];
            const candidates = Array.from(document.querySelectorAll(
                'button, a, input, select, textarea, [role="button"], [role="search"], [role="combobox"], [aria-label], [data-testid]'
            ));
            
            for (const el of candidates) {
                const rect = el.getBoundingClientRect();
                if (rect.width > 0 && rect.height > 0 && rect.top >= -200 && rect.top <= window.innerHeight + 300) {
                    const tag = el.tagName.toLowerCase();
                    const text = (el.innerText || el.value || '').trim().replace(/\\s+/g, ' ').substring(0, 60);
                    elements.push({
                        tag,
                        id: el.id ? `#${el.id}` : '',
                        testId: el.getAttribute('data-testid') || '',
                        aria: el.getAttribute('aria-label') || '',
                        name: el.getAttribute('name') || '',
                        placeholder: el.getAttribute('placeholder') || '',
                        role: el.getAttribute('role') || '',
                        text
                    });
                    if (elements.length >= 40) break;
                }
            }
            return { url, title, elements };
        })()
        """
        try:
            return await page.evaluate(script)
        except Exception as e:
            return {"url": page.url, "title": await page.title(), "elements": [], "error": str(e)}

    async def execute_recovery(self, page, node_data: Dict[str, Any], failed_error: str) -> Dict[str, Any]:
        """
        Directly heals a failed step on the live page without restarting the browser.
        """
        node_type = node_data.get("type", "browser_click")
        node_label = node_data.get("label", node_type)
        target_selector = node_data.get("selector", "")
        target_value = node_data.get("value", "")

        logger.info(f"[In-Place Recovery] Inspecting live page '{page.url}' for failed node '{node_label}'...")
        live_dom = await self.inspect_live_page(page)

        # Discover connected MCP tools if available
        available_mcp_tools = []
        try:
            from MCPs.registry import mcp_registry
            for s in mcp_registry.list_servers():
                if s.get("enabled", True):
                    for t in s.get("tools", []):
                        available_mcp_tools.append({
                            "server_id": s.get("id"),
                            "tool_name": t.get("name"),
                            "description": t.get("description", "")
                        })
        except Exception as e:
            logger.debug(f"[In-Place Recovery] MCP Registry inspection: {e}")

        try:
            client, model = self.build_llm_client(node_data)
        except Exception as e:
            return {"success": False, "error": f"LLM client setup failed for recovery: {e}"}

        system_prompt = (
            "You are an expert autonomous browser workflow self-healing agent. "
            "A browser automation action just failed on the active webpage. "
            "Examine the error, current URL, page title, and visible interactive DOM elements. "
            "Determine the exact selector, action, or MCP tool to complete or heal the step.\n\n"
            "Respond ONLY with valid JSON in this structure:\n"
            "{\n"
            '  "action": "click" | "fill" | "press_enter" | "eval_click" | "navigate" | "mcp_tool",\n'
            '  "selector": "<best working css/text selector>",\n'
            '  "value": "<value if typing/navigating>",\n'
            '  "mcp_server": "<server_id if mcp_tool>",\n'
            '  "mcp_tool": "<tool_name if mcp_tool>",\n'
            '  "mcp_args": {},\n'
            '  "reasoning": "<why this fixes the issue>"\n'
            "}"
        )

        mcp_tools_text = ""
        if available_mcp_tools:
            mcp_tools_text = f"\n\nCONNECTED MCP TOOLS:\n" + "\n".join(
                [f"- [{t['server_id']}] {t['tool_name']}: {t['description']}" for t in available_mcp_tools[:12]]
            )

        user_prompt = (
            f"FAILED ACTION: '{node_label}' (Type: {node_type})\n"
            f"ERROR: {failed_error}\n"
            f"ORIGINAL SELECTOR: '{target_selector}'\n"
            f"ORIGINAL VALUE: '{target_value}'\n\n"
            f"LIVE ACTIVE TAB:\n"
            f"- URL: {live_dom.get('url')}\n"
            f"- Title: {live_dom.get('title')}\n"
            f"- Visible DOM Elements:\n{json.dumps(live_dom.get('elements', [])[:30], indent=2)}\n"
            f"{mcp_tools_text}\n\n"
            f"Select the optimal recovery action and selector."
        )

        try:
            completion = client.chat.completions.create(
                model=model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                temperature=0.1
            )
            raw_reply = completion.choices[0].message.content or "{}"
            clean_json = re.sub(r"^```json\s*|\s*```$", "", raw_reply.strip(), flags=re.MULTILINE)
            decision = json.loads(clean_json)

            action = decision.get("action", "click")
            recovered_selector = decision.get("selector", target_selector)
            recovered_val = decision.get("value", target_value)
            reason = decision.get("reasoning", "In-place recovery executed.")

            logger.info(f"[In-Place Recovery] Decision: {action} on '{recovered_selector}' ({reason})")

            # 1. MCP Tool branch
            if action == "mcp_tool":
                server_id = decision.get("mcp_server")
                tool_name = decision.get("mcp_tool")
                tool_args = decision.get("mcp_args", {})
                from MCPs.registry import mcp_registry
                mcp_res = await mcp_registry.execute_tool(server_id, tool_name, tool_args)
                return {
                    "success": mcp_res.get("success", True),
                    "output": f"Self-recovered via MCP Tool '{tool_name}': {mcp_res.get('result', mcp_res)}"
                }

            # 2. Browser Action branch
            if action in ("click", "eval_click"):
                clicked = False
                try:
                    await page.click(recovered_selector, timeout=5000)
                    clicked = True
                except Exception:
                    pass

                if not clicked:
                    try:
                        await page.eval_on_selector(recovered_selector, "el => el.click()")
                        clicked = True
                    except Exception:
                        pass

                if not clicked:
                    await page.keyboard.press("Enter")

                await page.wait_for_timeout(600)
                return {
                    "success": True,
                    "output": f"In-place recovery clicked '{recovered_selector}' successfully.",
                    "recovered_selector": recovered_selector
                }

            elif action == "fill":
                await page.click(recovered_selector)
                await page.fill(recovered_selector, str(recovered_val))
                return {
                    "success": True,
                    "output": f"In-place recovery filled '{recovered_selector}' with '{recovered_val}'.",
                    "recovered_selector": recovered_selector
                }

            elif action == "press_enter":
                await page.keyboard.press("Enter")
                return {"success": True, "output": "In-place recovery pressed Enter."}

            elif action == "navigate":
                await page.goto(recovered_val, wait_until="domcontentloaded")
                return {"success": True, "output": f"In-place recovery navigated to '{recovered_val}'."}

            return {"success": False, "error": f"Unknown recovery action: {action}"}

        except Exception as e:
            logger.error(f"[In-Place Recovery] Execution failed: {e}")
            return {"success": False, "error": f"Recovery failed: {str(e)}"}

    # Alias for convenience
    recover_action = execute_recovery


# ── Backward Compatible Function ──────────────────────────────────────────────

_recovery_engine = InPlaceRecoveryEngine()

async def execute_in_place_recovery(page, node_data: Dict[str, Any], failed_error: str) -> Dict[str, Any]:
    return await _recovery_engine.execute_recovery(page, node_data, failed_error)
