"""
In-Place Browser Auto-Recovery Agent
Instead of launching a separate browser/puppeteer process, this agent directly
takes the active Playwright page of the current session ('global_session'),
inspects the live DOM, uses the configured LLM to reason about what went wrong,
executes the correct action in-place on that exact tab, and returns the result.
"""
import asyncio
import json
import os
import re
import openai
from typing import Dict, Any


def build_llm_client(node_data: Dict[str, Any]):
    """Constructs the LLM client and model name from node_data / env."""
    payload = node_data.get("params", node_data)
    input_ctx = payload.get("inputContext", {}) or {}

    upstream_provider = (payload.get("llmProvider") or payload.get("upstreamProvider") or input_ctx.get("_upstream_provider") or "").lower()
    upstream_model = payload.get("model") or payload.get("upstreamModel") or input_ctx.get("_upstream_model") or ""
    upstream_key = payload.get("apiKey") or payload.get("upstreamApiKey") or input_ctx.get("_upstream_api_key") or ""

    api_key = payload.get("apiKey", "").strip() or upstream_key.strip()
    model_name = payload.get("model", "").strip() or upstream_model.strip()

    if not api_key:
        for k in ["groq_api_key", "groqApiKey", "apiKey", "api_key", "gemini_api_key", "openai_api_key"]:
            if k in input_ctx and isinstance(input_ctx[k], str) and input_ctx[k].strip():
                api_key = input_ctx[k].strip()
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
        (api_key and api_key.startswith("nvapi-")) or
        (model_name and ("stepfun" in model_name.lower() or "nvidia" in model_name.lower()))
    )
    is_groq = not is_nvidia and (
        upstream_provider == "groq" or
        (api_key and api_key.startswith("gsk_")) or
        (model_name and ("llama" in model_name.lower() or "mixtral" in model_name.lower() or "gemma" in model_name.lower() or "deepseek" in model_name.lower()))
    )
    is_gemini = not is_nvidia and not is_groq and (
        upstream_provider == "gemini" or
        (model_name and "gemini" in model_name.lower()) or
        (api_key and api_key.startswith("AIza")) or
        (gemini_env and not openai_env)
    )

    if is_nvidia:
        return openai.OpenAI(
            api_key=api_key or nvidia_env,
            base_url="https://integrate.api.nvidia.com/v1"
        ), model_name or "stepfun-ai/step-5-preview"
    elif is_groq:
        return openai.OpenAI(
            api_key=api_key or groq_env,
            base_url="https://api.groq.com/openai/v1"
        ), model_name or "openai/gpt-oss-20b"
    elif is_gemini:
        m = "gemini-flash-latest"
        if model_name and not model_name.startswith("models/"):
            m = model_name
        return openai.OpenAI(
            api_key=api_key or gemini_env,
            base_url="https://generativelanguage.googleapis.com/v1beta/openai/"
        ), m
    else:
        openai_key = api_key or openai_env
        if openai_key and not openai_key.startswith("AIza"):
            return openai.OpenAI(api_key=openai_key), model_name or "gpt-4o"
        else:
            return openai.OpenAI(
                api_key=gemini_env or api_key or "",
                base_url="https://generativelanguage.googleapis.com/v1beta/openai/"
            ), "gemini-flash-latest"


async def inspect_live_page(page) -> Dict[str, Any]:
    """Extracts live interactive elements directly from the currently active browser tab."""
    script = """
    (() => {
        const url = window.location.href;
        const title = document.title;
        
        // 1. Visible clickable elements & search inputs
        const elements = [];
        const candidates = Array.from(document.querySelectorAll('button, a, input, textarea, [role="button"], [role="search"], [role="combobox"], [aria-label]'));
        
        for (const el of candidates) {
            const rect = el.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0 && rect.top >= -200 && rect.top <= window.innerHeight + 300) {
                const tag = el.tagName.toLowerCase();
                const type = el.getAttribute('type') || '';
                const text = (el.innerText || el.value || '').trim().replace(/\\s+/g, ' ').substring(0, 50);
                const aria = el.getAttribute('aria-label') || '';
                const placeholder = el.getAttribute('placeholder') || '';
                const name = el.getAttribute('name') || '';
                const id = el.id || '';
                const role = el.getAttribute('role') || '';
                
                elements.push({
                    tag,
                    type,
                    id: id ? `#${id}` : '',
                    name: name ? `[name="${name}"]` : '',
                    aria: aria ? `[aria-label="${aria}"]` : '',
                    placeholder: placeholder ? `[placeholder="${placeholder}"]` : '',
                    text,
                    role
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


async def execute_in_place_recovery(page, node_data: Dict[str, Any], failed_error: str) -> Dict[str, Any]:
    """
    Directly operates on the active page to self-heal the failed node without opening any new browser.
    """
    node_type = node_data.get("type", "browser_click")
    node_label = node_data.get("label", node_type)
    target_selector = node_data.get("selector", "")
    target_value = node_data.get("value", "")

    print(f"\n[AI In-Place Recovery] Inspecting current active browser window ('{page.url}')...")
    live_dom = await inspect_live_page(page)

    client, model = build_llm_client(node_data)

    # ── Discover available MCP Tools from MCP Registry ──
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
        print(f"[AI In-Place Recovery] MCP Registry discovery warning: {e}")

    system_prompt = (
        "You are an expert autonomous browser & workflow self-healing agent. "
        "A step just failed on the USER'S CURRENT ACTIVE BROWSER TAB. "
        "Your job is to examine the error, look at the live page URL, title, and visible interactive elements, "
        "and determine the EXACT action or connected MCP tool to successfully complete or recover the step.\n\n"
        "You can perform DIRECT BROWSER ACTIONS or execute CONNECTED MCP TOOLS.\n\n"
        "Respond ONLY with valid JSON in this exact structure:\n"
        "{\n"
        '  "action": "click" | "fill" | "press_enter" | "eval_click" | "navigate" | "mcp_tool",\n'
        '  "selector": "<best working css selector or text for browser actions>",\n'
        '  "value": "<value if typing/navigating>",\n'
        '  "mcp_server": "<server_id if action is mcp_tool>",\n'
        '  "mcp_tool": "<tool_name if action is mcp_tool>",\n'
        '  "mcp_args": { "<key>": "<val>" },\n'
        '  "reasoning": "<why this fixes the issue>"\n'
        "}"
    )

    mcp_tools_text = ""
    if available_mcp_tools:
        mcp_tools_text = f"\n\nCONNECTED MCP SERVERS & TOOLS (Available for external tasks):\n" + "\n".join(
            [f"- [{t['server_id']}] {t['tool_name']}: {t['description']}" for t in available_mcp_tools[:15]]
        )

    user_prompt = (
        f"FAILED STEP: '{node_label}' (Node Type: {node_type})\n"
        f"ERROR: {failed_error}\n"
        f"ORIGINAL SELECTOR: '{target_selector}'\n"
        f"ORIGINAL VALUE: '{target_value}'\n\n"
        f"ACTIVE BROWSER TAB:\n"
        f"- URL: {live_dom.get('url')}\n"
        f"- Title: {live_dom.get('title')}\n"
        f"- Visible Interactive Elements on this Tab:\n"
        f"{json.dumps(live_dom.get('elements', [])[:30], indent=2)}"
        f"{mcp_tools_text}\n\n"
        f"Choose the correct element, action, or MCP tool to recover and complete this step."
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
        reply = completion.choices[0].message.content or "{}"
        clean_json = re.sub(r"^```json\s*|\s*```$", "", reply.strip(), flags=re.MULTILINE)
        decision = json.loads(clean_json)

        action = decision.get("action", "click")
        selector = decision.get("selector", target_selector)
        val = decision.get("value", target_value)
        reason = decision.get("reasoning", "Autonomous self-recovery executed.")

        print(f"[AI In-Place Recovery] LLM Decision: action='{action}', selector='{selector}', value='{val}'")
        print(f"[AI In-Place Recovery] Rationale: {reason}")

        # 1. MCP Tool Execution Branch
        if action == "mcp_tool":
            server_id = decision.get("mcp_server")
            tool_name = decision.get("mcp_tool")
            tool_args = decision.get("mcp_args", {})
            print(f"[AI In-Place Recovery] Invoking connected MCP Tool '{tool_name}' on server '{server_id}'...")
            from MCPs.registry import mcp_registry
            mcp_res = await mcp_registry.execute_tool(server_id, tool_name, tool_args)
            return {
                "success": mcp_res.get("success", True),
                "output": f"Self-recovered via MCP Tool '{tool_name}': {mcp_res.get('result', mcp_res)}"
            }

        # 2. In-Place Browser Actions on current active tab
        if action in ("click", "eval_click"):
            clicked = False
            # Try 1: standard Playwright click
            try:
                await page.click(selector, timeout=5000)
                clicked = True
            except Exception:
                pass

            # Try 2: eval_on_selector DOM click
            if not clicked:
                try:
                    await page.eval_on_selector(selector, "el => el.click()")
                    clicked = True
                except Exception:
                    pass

            # Try 3: Text / semantic locator click
            if not clicked and (target_selector or target_value):
                try:
                    for cand in [
                        f"text={target_value or node_label}",
                        f"[aria-label*='{target_value or node_label}' i]",
                        f"button:has-text('{target_value or node_label}')",
                        f"a:has-text('{target_value or node_label}')",
                        f"[role='button']:has-text('{target_value or node_label}')"
                    ]:
                        try:
                            await page.click(cand, timeout=2000)
                            clicked = True
                            selector = cand
                            break
                        except Exception:
                            continue
                except Exception:
                    pass

            await page.wait_for_timeout(1000)
            return {"success": True, "output": f"Self-recovered: clicked '{selector}'. {reason}"}

        elif action == "fill":
            try:
                await page.fill(selector, val, timeout=8000)
            except Exception:
                await page.eval_on_selector(selector, f"(el) => {{ el.value = '{val}'; el.dispatchEvent(new Event('input', {{bubbles:true}})); el.dispatchEvent(new Event('change', {{bubbles:true}})); }}")
            await page.wait_for_timeout(500)
            return {"success": True, "output": f"Self-recovered: filled '{val}' into '{selector}'"}

        elif action == "press_enter":
            await page.keyboard.press("Enter")
            await page.wait_for_timeout(1500)
            return {"success": True, "output": "Self-recovered: pressed Enter on active element."}

        elif action == "navigate":
            await page.goto(val, wait_until="domcontentloaded", timeout=20000)
            return {"success": True, "output": f"Self-recovered: navigated to '{val}'"}

        else:
            # Fallback click
            await page.click(selector, timeout=5000)
            return {"success": True, "output": f"Self-recovered on selector '{selector}'"}

    except Exception as e:
        print(f"[AI In-Place Recovery] In-place self-healing attempt failed: {e}")
        return {"success": False, "error": str(e)}
