import json
import asyncio
from typing import Dict, Any, List, Optional

# Error patterns that indicate a stale/invalid element ref
STALE_REF_ERRORS = [
    "does not match any elements",
    "element is not attached",
    "element was detached",
    "no such element",
]

def _is_aborted() -> bool:
    try:
        import sys
        main_mod = sys.modules.get('__main__')
        if main_mod and getattr(main_mod, 'is_execution_aborted', False):
            return True
        import main
        if getattr(main, 'is_execution_aborted', False):
            return True
    except Exception:
        pass
    return False

class AgentRuntime:
    def __init__(self, client, model, mcp_client, openai_tools, send_log_fn, max_steps: int = 25):
        self.client = client
        self.model = model
        self.mcp_client = mcp_client
        self.tools = openai_tools
        self.send_log = send_log_fn
        self.max_steps = max_steps
        
        # Persistent memory across all tasks in this session
        self.memory = {
            "episodic": [],    # What happened
            "semantic": [],    # Facts learned
            "procedural": [],  # How to do things (skills)
            "failure": []      # What failed and why
        }
        self.attempt_history = []   # All tool calls ever made in this session
        self.task_count = 0

    async def _get_live_browser_state(self) -> str:
        """
        Gathers a rich, actionable live snapshot directly from the browser DOM:
        - Current URL & Title
        - Detected popups/modals (and auto-dismisses them)
        - Available Filters & Options (Brands, Gender, Rating, Categories)
        - Visible Products with authentic names, prices, direct URLs, and click targets
        - Scroll progress
        """
        script = """
        (() => {
            // 1. Auto-dismiss obstructive popups, cookie consent, or location banners
            let dismissed = [];
            const dismissCandidates = Array.from(document.querySelectorAll('button, a, input[type="button"], input[type="submit"], [role="button"], span'));
            for (const el of dismissCandidates) {
                const txt = (el.innerText || el.value || el.getAttribute('aria-label') || '').trim().toLowerCase();
                if (['dismiss', 'close', 'accept cookies', 'accept all', 'i agree', 'not now', 'decline', 'skip', 'got it'].includes(txt)) {
                    const rect = el.getBoundingClientRect();
                    if (rect.width > 0 && rect.height > 0 && rect.top >= 0 && rect.top <= window.innerHeight) {
                        try {
                            el.click();
                            dismissed.push(txt);
                            break;
                        } catch (e) {}
                    }
                }
            }

            // 2. Current URL and Page info
            const url = window.location.href;
            const title = document.title;
            const scrollY = Math.round(window.scrollY);
            const maxScroll = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
            const scrollPos = `${scrollY}px / ${maxScroll}px`;

            // 3. Extract interactive exploration options (Filters, Categories, Brands)
            const filters = [];
            const filterEls = Array.from(document.querySelectorAll(
                '#s-refinements li, #filters li, aside li, [data-component-type="s-refinement-group"] li, [class*="filter" i] li, [class*="facet" i]'
            ));
            for (const el of filterEls) {
                const txt = (el.innerText || '').trim().replace(/\\s+/g, ' ');
                if (txt && txt.length >= 2 && txt.length < 35 && !filters.includes(txt)) {
                    filters.push(txt);
                    if (filters.length >= 14) break;
                }
            }

            // 4. Extract visible products on page
            const products = [];
            
            // Amazon search results
            const amzItems = Array.from(document.querySelectorAll('div[data-component-type="s-search-result"], .s-result-item[data-asin]'));
            for (const item of amzItems) {
                const asin = item.getAttribute('data-asin');
                if (!asin) continue;
                const titleEl = item.querySelector('h2 a span, h2 span, h2');
                const priceEl = item.querySelector('.a-price .a-offscreen, .a-price');
                const linkEl = item.querySelector('h2 a');
                if (titleEl) {
                    const name = titleEl.innerText.trim();
                    const price = priceEl ? priceEl.innerText.trim() : 'Price not listed';
                    let href = linkEl ? linkEl.getAttribute('href') : '';
                    if (href && href.startsWith('/')) href = 'https://www.amazon.com' + href;
                    products.push({ name, price, url: href });
                    if (products.length >= 12) break;
                }
            }

            // Generic e-commerce fallback
            if (products.length === 0) {
                const cards = Array.from(document.querySelectorAll('article, [class*="product-card" i], [class*="product-item" i], [class*="product" i], [data-testid*="product" i]')).slice(0, 15);
                for (const card of cards) {
                    const h = card.querySelector('h3, h2, h4, a[title]');
                    const p = card.querySelector('[class*="price" i], span:not(:empty)');
                    const a = card.querySelector('a[href]');
                    if (h && (h.innerText || '').trim().length > 3) {
                        const name = h.innerText.trim();
                        let price = 'Check on page';
                        const m = (card.innerText || '').match(/(?:\\$|₹|£|€|INR|USD)\\s?[\\d,]+(?:\\.\\d+)?/i);
                        if (m) price = m[0];
                        products.push({
                            name: name,
                            price: price,
                            url: a ? a.href : ''
                        });
                        if (products.length >= 10) break;
                    }
                }
            }

            return {
                url,
                title,
                scrollPos,
                dismissed,
                filters,
                products
            };
        })()
        """
        try:
            raw = await self.mcp_client.call_tool("puppeteer_evaluate", {"script": script})
            data = None
            if isinstance(raw, dict) and "content" in raw and raw["content"]:
                txt = raw["content"][0].get("text", "")
                if "Execution result:" in txt:
                    txt = txt.replace("Execution result:", "").strip()
                data = json.loads(txt)
            elif isinstance(raw, str):
                data = json.loads(raw)
            
            if not data or not isinstance(data, dict):
                return ""

            out_lines = []
            out_lines.append(f"🌐 [CURRENT PAGE]: {data.get('url', '')} | Title: '{data.get('title', '')}'")
            out_lines.append(f"📜 [SCROLL POSITION]: {data.get('scrollPos', '')}")
            
            if data.get("dismissed"):
                out_lines.append(f"🛡️ [AUTO-DISMISSED OVERLAYS]: {', '.join(data['dismissed'])}")

            filters = data.get("filters", [])
            if filters:
                out_lines.append("\n🏷️ [AVAILABLE FILTERS & OPTIONS TO EXPLORE]:")
                out_lines.append("  " + " | ".join(filters[:10]))
                out_lines.append("  (Tip: Try clicking an option with `apply_filter(filter_name='...')` or `click_element(text='...')`)")

            products = data.get("products", [])
            if products:
                out_lines.append("\n📦 [VISIBLE PRODUCTS ON PAGE (Exploitation Candidates)]:")
                for i, p in enumerate(products, 1):
                    out_lines.append(f"{i}. Name: {p.get('name')}")
                    out_lines.append(f"   Price: {p.get('price')} | URL: {p.get('url')}")
                    short_name = p.get('name', '')[:30]
                    out_lines.append(f"   Click target: `click_element(text='{short_name}')`")
            else:
                out_lines.append("\n(No structured product listings detected yet. Use `search_in_page` or `scroll_page(direction='down')`.)")

            return "\n".join(out_lines)

        except Exception as e:
            return f"[Live state unavailable: {str(e)}]"

    async def _smart_click(self, text: Optional[str] = None, selector: Optional[str] = None) -> str:
        """Robust click by visible text or selector that scrolls into view and triggers synthetic events."""
        t_clean = (text or "").replace('"', '\\"').replace("'", "\\'").strip()
        s_clean = (selector or "").replace('"', '\\"').replace("'", "\\'").strip()
        
        script = f"""
        (() => {{
            let target = null;
            const targetText = "{t_clean}".toLowerCase().trim();
            const targetSelector = "{s_clean}";

            if (targetSelector && targetSelector !== "None" && targetSelector !== "") {{
                try {{ target = document.querySelector(targetSelector); }} catch (e) }}
            }}

            if (!target && targetText) {{
                const candidates = Array.from(document.querySelectorAll('button, a, input, [role="button"], label, span, div, h2, h3'));
                // 1. Exact match
                for (const el of candidates) {{
                    const txt = (el.innerText || el.value || el.getAttribute('aria-label') || '').toLowerCase().trim();
                    if (txt === targetText && el.offsetParent !== null) {{
                        target = el;
                        break;
                    }}
                }}
                // 2. Substring match
                if (!target) {{
                    for (const el of candidates) {{
                        const txt = (el.innerText || el.value || el.getAttribute('aria-label') || '').toLowerCase().trim();
                        if (txt && txt.includes(targetText) && el.offsetParent !== null) {{
                            target = el;
                            break;
                        }}
                    }}
                }}
            }}

            if (!target) return "No element found matching text '" + targetText + "' or selector '" + targetSelector + "'";

            target.scrollIntoView({{ behavior: 'smooth', block: 'center' }});
            
            // Dispatch click events
            target.dispatchEvent(new MouseEvent('mousedown', {{ bubbles: true, cancelable: true, view: window }}));
            target.dispatchEvent(new MouseEvent('mouseup', {{ bubbles: true, cancelable: true, view: window }}));
            target.dispatchEvent(new MouseEvent('click', {{ bubbles: true, cancelable: true, view: window }}));
            if (typeof target.click === 'function') target.click();

            return "Clicked element: " + (target.innerText || target.getAttribute('aria-label') || target.tagName).trim().substring(0, 60);
        }})()
        """
        raw_res = await self.mcp_client.call_tool("puppeteer_evaluate", {"script": script})
        await asyncio.sleep(1.5)  # Wait for page interaction to settle
        return f"Click execution result: {raw_res}"

    async def _apply_filter(self, filter_name: str) -> str:
        """Finds and applies a catalog filter checkbox or link."""
        f_clean = filter_name.replace('"', '\\"').replace("'", "\\'").strip()
        script = f"""
        (() => {{
            const filterName = "{f_clean}".toLowerCase().trim();
            const candidates = Array.from(document.querySelectorAll('#s-refinements a, #s-refinements li, aside a, [class*="filter" i] a, label'));
            for (const el of candidates) {{
                const txt = (el.innerText || el.textContent || '').toLowerCase().trim();
                if (txt.includes(filterName)) {{
                    const clickable = el.querySelector('a, input[type="checkbox"], span') || el;
                    clickable.scrollIntoView({{ behavior: 'smooth', block: 'center' }});
                    clickable.click();
                    return "Successfully applied filter: " + filterName;
                }}
            }}
            return "Filter matching '" + filterName + "' not found in filter list";
        }})()
        """
        raw_res = await self.mcp_client.call_tool("puppeteer_evaluate", {"script": script})
        await asyncio.sleep(2.0)  # Wait for AJAX product list update
        return f"Filter Result: {raw_res}"

    async def _dismiss_popups(self) -> str:
        """Dismiss any active modals, shipping notifications, or cookie banners."""
        script = """
        (() => {
            let count = 0;
            const buttons = Array.from(document.querySelectorAll('button, a, input[type="button"], input[type="submit"], [role="button"], span'));
            for (const el of buttons) {
                const txt = (el.innerText || el.value || el.getAttribute('aria-label') || '').trim().toLowerCase();
                if (['dismiss', 'close', 'accept cookies', 'accept all', 'i agree', 'not now', 'decline', 'skip', 'got it'].includes(txt)) {
                    try {
                        el.click();
                        count++;
                    } catch (e) {}
                }
            }
            return count > 0 ? `Dismissed ${count} overlay(s).` : "No active popups found.";
        })()
        """
        raw_res = await self.mcp_client.call_tool("puppeteer_evaluate", {"script": script})
        await asyncio.sleep(0.5)
        return f"Dismiss result: {raw_res}"

    async def _inspect_product(self, product_name: Optional[str] = None, selector: Optional[str] = None) -> str:
        """Inspects full details of a specific product card."""
        t_clean = (product_name or "").replace('"', '\\"').replace("'", "\\'").strip()
        script = f"""
        (() => {{
            const pName = "{t_clean}".toLowerCase().trim();
            const items = Array.from(document.querySelectorAll('div[data-component-type="s-search-result"], .s-result-item[data-asin], article, [class*="product-card" i]'));
            for (const item of items) {{
                const txt = (item.innerText || '').toLowerCase();
                if (pName && txt.includes(pName)) {{
                    const titleEl = item.querySelector('h2 a span, h2 span, h2, h3');
                    const priceEl = item.querySelector('.a-price .a-offscreen, .a-price, [class*="price" i]');
                    const linkEl = item.querySelector('h2 a, a[href]');
                    const ratingEl = item.querySelector('span[aria-label*="star" i], span[aria-label*="out of" i]');
                    
                    let href = linkEl ? linkEl.getAttribute('href') : '';
                    if (href && href.startsWith('/')) href = 'https://www.amazon.com' + href;
                    
                    return JSON.stringify({{
                        name: titleEl ? titleEl.innerText.trim() : 'Title found',
                        price: priceEl ? priceEl.innerText.trim() : 'Price not shown',
                        rating: ratingEl ? ratingEl.getAttribute('aria-label') : 'Rating not found',
                        url: href
                    }});
                }}
            }}
            return "Product not found matching: " + pName;
        }})()
        """
        raw_res = await self.mcp_client.call_tool("puppeteer_evaluate", {"script": script})
        return f"Inspected Product Details: {raw_res}"

    async def execute(self, task_goal: str, system_prompt: str) -> str:
        self.send_log("[AgentRuntime] Initiating Autonomous Browser Loop...")
        self.send_log(f"[AgentRuntime] Goal: {task_goal}")

        # Check immediate live browser state before step 1
        self.send_log("[AgentRuntime] Inspecting active browser state...")
        initial_state = await self._get_live_browser_state()

        messages = [
            {
                "role": "system",
                "content": (
                    system_prompt
                    + "\n\n"
                    + "You are an autonomous browser agent with direct MCP control of an active, live headed Chrome browser window.\n"
                    + "=====================================================================\n"
                    + "MISSION & RECOVERY GUIDELINES:\n"
                    + "1. IMMEDIATE OBJECTIVE: A workflow action failed or needs recovery. Inspect the active page, locate the appropriate element, execute the requested action, or confirm completion.\n"
                    + "2. MINIMAL STEPS: Do not loop indefinitely. In 1 to 2 tool calls maximum, perform the required click, type, wait, or state verification and then write your final response to complete the task.\n"
                    + "3. PERSISTENT BROWSER: Do not reload or navigate away from the current page unless explicitly requested.\n"
                    + "4. COMPLETION: Once you have executed the click or extracted the text/response, provide your final answer to conclude the step.\n"
                    + "====================================================================="
                )
            },
            {
                "role": "user",
                "content": (
                    f"Task: {task_goal}\n\n"
                    + f"[INITIAL LIVE BROWSER STATE AT START]:\n{initial_state}"
                )
            }
        ]

        step = 0

        while step < self.max_steps:
            if _is_aborted():
                self.send_log("[AgentLoop] Stop signal detected. Halting execution loop immediately.")
                return "Workflow execution stopped by user."

            step += 1
            self.send_log(f"[AgentLoop Step {step}] Thinking...")

            loop = asyncio.get_running_loop()
            kwargs = {
                "model": self.model,
                "messages": messages,
            }
            if self.tools:
                kwargs["tools"] = self.tools
                kwargs["tool_choice"] = "auto"

            response = None
            for retry_attempt in range(5):
                if _is_aborted():
                    self.send_log("[AgentLoop] Stop signal detected. Halting immediately.")
                    return "Workflow execution stopped by user."

                try:
                    response = await loop.run_in_executor(
                        None,
                        lambda: self.client.chat.completions.create(**kwargs)
                    )
                    break
                except Exception as llm_err:
                    err_str = str(llm_err)
                    if any(x in err_str.lower() for x in ["model_not_found", "404", "does not exist", "decommissioned", "not supported", "400"]):
                        # Try fast alternative Groq model
                        for alt_model in ["openai/gpt-oss-20b", "openai/gpt-oss-120b", "qwen/qwen3.8-27b", "llama-3.3-70b-versatile", "llama-3.1-8b-instant"]:
                            if kwargs.get("model") != alt_model:
                                self.send_log(f"[AgentLoop Fallback] Model '{kwargs.get('model')}' unavailable. Trying '{alt_model}'...")
                                kwargs["model"] = alt_model
                                self.model = alt_model
                                try:
                                    response = await loop.run_in_executor(
                                        None,
                                        lambda: self.client.chat.completions.create(**kwargs)
                                    )
                                    break
                                except Exception:
                                    continue
                        if response:
                            break
                    if "429" in err_str or "RESOURCE_EXHAUSTED" in err_str:
                        wait_sec = 4.0 * (retry_attempt + 1)
                        import re
                        delay_match = re.search(r"retry in (\d+(?:\.\d+)?)s", err_str) or re.search(r"retryDelay': '(\d+)s'", err_str)
                        if delay_match:
                            try:
                                wait_sec = min(float(delay_match.group(1)) + 1.0, 30.0)
                            except Exception:
                                pass
                        self.send_log(f"[RateLimit] 429 Quota reached. Auto-waiting {wait_sec:.1f}s before resuming...")
                        waited = 0.0
                        while waited < wait_sec:
                            if _is_aborted():
                                self.send_log("[AgentLoop] Stop signal detected while waiting. Halting loop.")
                                return "Workflow execution stopped by user."
                            await asyncio.sleep(0.2)
                            waited += 0.2
                    else:
                        self.send_log(f"[AgentLoop Error] LLM Call Failed: {err_str}")
                        raise llm_err

            if not response:
                raise RuntimeError("LLM request failed after quota retries.")

            message = response.choices[0].message
            
            if hasattr(message, "to_dict"):
                assistant_turn = message.to_dict()
            else:
                assistant_turn = {"role": "assistant", "content": message.content or ""}
                if message.tool_calls:
                    assistant_turn["tool_calls"] = []
                    for tc in message.tool_calls:
                        tc_dict = {
                            "id": tc.id,
                            "type": "function",
                            "function": {
                                "name": tc.function.name,
                                "arguments": tc.function.arguments
                            }
                        }
                        if hasattr(tc, "extra_content") and tc.extra_content:
                            tc_dict["extra_content"] = tc.extra_content
                        assistant_turn["tool_calls"].append(tc_dict)

            messages.append(assistant_turn)

            # Broadcast pure LLM response / thinking content to UI
            if message.content:
                try:
                    import requests
                    requests.post('http://localhost:3000/api/stream/broadcast', json={
                        "event": "llm_message",
                        "data": {
                            "id": f"llm_{asyncio.get_event_loop().time()}_{step}",
                            "provider": getattr(self, "provider", "LLM"),
                            "model": str(self.model),
                            "type": "thinking" if message.tool_calls else "response",
                            "response": message.content,
                            "timestamp": ""
                        }
                    }, timeout=0.8)
                except Exception:
                    pass

            # ── No tool call = agent wrote a final message for the task ──
            if not message.tool_calls:
                report = message.content or "Task completed successfully."
                self.send_log(f"[AgentLoop] Task complete. Report: {report}")
                self.task_count += 1
                await self._reflect("session", True)
                return report

            # ── Execute every tool call in this response turn ──
            for tool_call in message.tool_calls:
                if _is_aborted():
                    self.send_log("[AgentLoop] Execution aborted by user stop signal. Halting remaining tool calls.")
                    return "Workflow execution stopped by user."

                name = tool_call.function.name
                args_str = tool_call.function.arguments

                self.send_log(f"[ToolRouter] Routing tool call: {name}")

                try:
                    args = json.loads(args_str) if args_str else {}

                    if name == "ask_human":
                        tool_response_text = await self._handle_human_in_loop(args, messages)
                    else:
                        tool_response_text = await self._execute_mcp_tool(name, args)

                except Exception as e:
                    self.send_log(f"[FailureManager] Tool Execution Error: {str(e)}")
                    self.memory["failure"].append(
                        f"Failed {name} with {args_str}. Error: {str(e)}"
                    )
                    tool_response_text = f"Error: {str(e)}. DIAGNOSE and RECOVER — try a different approach."

                messages.append({
                    "role": "tool",
                    "tool_call_id": tool_call.id,
                    "name": name,
                    "content": tool_response_text
                })

                if name == "ask_human" and any(
                    word in tool_response_text.lower()
                    for word in ["stop", "exit", "quit", "bye", "done"]
                ):
                    self.send_log("[AgentLoop] User requested stop. Exiting session.")
                    await self._reflect("session", True)
                    return "Session ended by user request."

        self.send_log(f"[AgentLoop] Reached maximum step limit ({self.max_steps}). Finishing.")
        return "Reached maximum execution steps."

    async def _handle_human_in_loop(self, args: Dict, messages: List) -> str:
        question = args.get("question", "")
        self.send_log(f"[HumanManager] Asking Human: {question}")
        self.send_log("Waiting for human response...")

        import sys
        main_module = sys.modules.get('__main__')

        if main_module:
            main_module.global_human_reply = None
            timeout = 300
            elapsed = 0
            while main_module.global_human_reply is None and elapsed < timeout:
                await asyncio.sleep(0.5)
                elapsed += 0.5
            
            reply = main_module.global_human_reply or "Human did not respond in time."
            self.send_log(f"[HumanManager] Received human context: {reply}")

            self.memory["episodic"].append(
                f"[Task {self.task_count + 1}] Asked: {question} → Answer: {reply}"
            )
            main_module.global_human_reply = None
            return reply

        return "Error: Human unavailable."

    async def _execute_mcp_tool(self, name: str, args: Dict) -> str:
        if _is_aborted():
            return "Workflow execution stopped by user."
        self.attempt_history.append({"tool": name, "args": args})

        action_summary = ""

        # 1. Specialized Click Element Tool (or intercepting puppeteer_click)
        if name in ("click_element", "puppeteer_click"):
            text = args.get("text")
            selector = args.get("selector")
            self.send_log(f"[ExecutionManager] Executing smart click (text='{text}', selector='{selector}')...")
            action_summary = await self._smart_click(text=text, selector=selector)

        # 2. Specialized Apply Filter Tool
        elif name == "apply_filter":
            filter_name = str(args.get("filter_name", ""))
            self.send_log(f"[ExecutionManager] Applying catalog filter: '{filter_name}'...")
            action_summary = await self._apply_filter(filter_name=filter_name)

        # 3. Specialized Dismiss Popups Tool
        elif name == "dismiss_popups":
            self.send_log("[ExecutionManager] Dismissing active popups/modals...")
            action_summary = await self._dismiss_popups()

        # 4. Specialized Inspect Product Tool
        elif name == "inspect_product":
            product_name = args.get("product_name")
            selector = args.get("selector")
            self.send_log(f"[ExecutionManager] Inspecting product: '{product_name}'...")
            action_summary = await self._inspect_product(product_name=product_name, selector=selector)

        # 5. Specialized Scroll Page Tool
        elif name == "scroll_page":
            direction = str(args.get("direction", "down")).lower()
            amount = int(args.get("amount", 800))
            if direction == "down":
                script = f"window.scrollBy({{ top: {amount}, left: 0, behavior: 'smooth' }}); 'Scrolled down by {amount}px';"
            elif direction == "up":
                script = f"window.scrollBy({{ top: -{amount}, left: 0, behavior: 'smooth' }}); 'Scrolled up by {amount}px';"
            elif direction == "right":
                script = f"window.scrollBy({{ top: 0, left: {amount}, behavior: 'smooth' }}); 'Scrolled right by {amount}px';"
            else:
                script = f"window.scrollBy({{ top: 0, left: -{amount}, behavior: 'smooth' }}); 'Scrolled left by {amount}px';"
            
            self.send_log(f"[ExecutionManager] Executing scroll_page ({direction} by {amount}px)...")
            await self.mcp_client.call_tool("puppeteer_evaluate", {"script": script})
            await asyncio.sleep(1.0) # Allow lazy loading
            action_summary = f"Scrolled {direction} by {amount} pixels."

        # 6. Specialized Zoom Page Tool
        elif name == "zoom_page":
            level = float(args.get("level", 1.0))
            script = f"document.body.style.zoom = '{level}'; `Page zoom set to {level * 100}%`;"
            self.send_log(f"[ExecutionManager] Executing zoom_page (level {level})...")
            await self.mcp_client.call_tool("puppeteer_evaluate", {"script": script})
            action_summary = f"Page zoom set to {level * 100}%."

        # 7. Specialized Search In Page Tool
        elif name == "search_in_page":
            query = str(args.get("query", ""))
            selector = args.get("selector")
            self.send_log(f"[ExecutionManager] Executing search_in_page (query: '{query}')...")
            
            script = f"""
            (() => {{
                let input = null;
                if ("{selector}" && "{selector}" !== "None") {{
                    input = document.querySelector("{selector}");
                }}
                if (!input) {{
                    const candidates = [
                        '#twotabsearchtextbox',
                        'input[name="q"]',
                        'textarea[name="q"]',
                        'input[type="search"]',
                        'input[id*="search" i]',
                        'input[name*="search" i]',
                        'input[placeholder*="search" i]'
                    ];
                    for (const sel of candidates) {{
                        const el = document.querySelector(sel);
                        if (el && el.offsetParent !== null) {{ input = el; break; }}
                    }}
                }}
                if (!input) input = document.querySelector('input[type="text"]');
                if (!input) return "Search input element not found on page";

                input.focus();
                input.value = "{query}";
                input.dispatchEvent(new Event('input', {{ bubbles: true }}));
                input.dispatchEvent(new Event('change', {{ bubbles: true }}));

                const form = input.closest('form');
                if (form) {{
                    const submitBtn = form.querySelector('button[type="submit"], input[type="submit"], #nav-search-submit-button, input[name="btnK"]');
                    if (submitBtn) {{
                        submitBtn.click();
                        return "Entered '{query}' and clicked submit";
                    }}
                    form.submit();
                    return "Entered '{query}' and submitted form";
                }}

                input.dispatchEvent(new KeyboardEvent('keydown', {{ key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }}));
                return "Entered '{query}' and dispatched Enter key";
            }})()
            """
            result = await self.mcp_client.call_tool("puppeteer_evaluate", {"script": script})
            await asyncio.sleep(2.5) # Wait for results navigation
            action_summary = f"Search executed for '{query}'. Observation: {result}"

        else:
            # MCP Builtin Tools (puppeteer_navigate, puppeteer_evaluate, puppeteer_screenshot, etc.)
            self.send_log(f"[ExecutionManager] Executing {name} via MCP with args: {args}...")
            raw_result = await self.mcp_client.call_tool(name, args)
            action_summary = f"Executed {name}."
            if isinstance(raw_result, dict) and "content" in raw_result:
                action_summary += f" Output: {raw_result['content']}"

        # ── ALWAYS ATTACH FRESH LIVE BROWSER STATE TO THE OBSERVATION ──
        live_state = await self._get_live_browser_state()
        combined_observation = f"{action_summary}\n\n[UPDATED LIVE BROWSER STATE]:\n{live_state}"
        
        self.send_log(f"[ObservationManager] Live state refreshed ({len(combined_observation)} chars).")
        return combined_observation

    async def _reflect(self, task: str, success: bool):
        self.send_log("[ReflectionManager] Task run concluded.")
