import asyncio
import json
import requests
import sys

from .mcp_playwright_client import MCPPlaywrightClient
from .agent_runtime import AgentRuntime

def send_log_to_ui(message):
    try:
        requests.post('http://localhost:3000/api/stream/broadcast', json={
            "event": "agent_log",
            "data": {"message": message}
        }, timeout=1.0)
    except Exception:
        pass
    print(message)

def format_mcp_to_openai_tools(mcp_tools):
    openai_tools = []
    for tool in mcp_tools:
        openai_tools.append({
            "type": "function",
            "function": {
                "name": tool["name"],
                "description": tool.get("description", ""),
                "parameters": tool.get("inputSchema", {"type": "object", "properties": {}})
            }
        })
    # First-class specialized browser exploration & exploitation tools
    openai_tools.extend([
        {
            "type": "function",
            "function": {
                "name": "click_element",
                "description": "Click any interactive element on the page (links, buttons, filters, checkboxes, product cards) by visible text or CSS selector. Automatically scrolls into view and triggers click.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "text": {
                            "type": "string",
                            "description": "Visible text of the button, link, filter, or product card to click (e.g. 'Dismiss', 'Nike', 'Men', or product title snippet)"
                        },
                        "selector": {
                            "type": "string",
                            "description": "Optional CSS selector of the element to click"
                        }
                    }
                }
            }
        },
        {
            "type": "function",
            "function": {
                "name": "apply_filter",
                "description": "Actively explore options: select a brand, category, rating, or price filter (e.g. 'Nike', 'adidas', 'Men', 'Women', '4 Stars & Up') to refine the product catalog.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "filter_name": {
                            "type": "string",
                            "description": "The exact name or keyword of the filter to click (e.g. 'Nike', 'Men', '4 Stars & Up')"
                        }
                    },
                    "required": ["filter_name"]
                }
            }
        },
        {
            "type": "function",
            "function": {
                "name": "dismiss_popups",
                "description": "Dismiss any active modals, shipping notifications ('Dismiss'), location prompts, or cookie consent banners covering the page.",
                "parameters": {
                    "type": "object",
                    "properties": {}
                }
            }
        },
        {
            "type": "function",
            "function": {
                "name": "inspect_product",
                "description": "Exploit product details: click into a product listing to inspect its authentic price, specifications, reviews, and URL, or retrieve its full details.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "product_name": {
                            "type": "string",
                            "description": "Title or keyword of the product to inspect"
                        },
                        "selector": {
                            "type": "string",
                            "description": "Optional CSS selector of the product link or card"
                        }
                    }
                }
            }
        },
        {
            "type": "function",
            "function": {
                "name": "scroll_page",
                "description": "Scroll the active browser page vertically or horizontally to reveal new content, lazy-loaded products, or footer.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "direction": {
                            "type": "string",
                            "enum": ["down", "up", "left", "right"],
                            "description": "Direction to scroll"
                        },
                        "amount": {
                            "type": "number",
                            "description": "Pixels to scroll (default 800)"
                        }
                    },
                    "required": ["direction"]
                }
            }
        },
        {
            "type": "function",
            "function": {
                "name": "zoom_page",
                "description": "Zoom in or zoom out on the page content to see more or examine details.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "level": {
                            "type": "number",
                            "description": "Zoom ratio, e.g. 1.0 (normal 100%), 0.8 (zoom out 80%), 1.25 (zoom in 125%)"
                        }
                    },
                    "required": ["level"]
                }
            }
        },
        {
            "type": "function",
            "function": {
                "name": "search_in_page",
                "description": "Find an input/search box, fill a query, and execute search.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "query": {
                            "type": "string",
                            "description": "The search term or keyword to look for"
                        },
                        "selector": {
                            "type": "string",
                            "description": "Optional specific CSS selector of search input box"
                        }
                    },
                    "required": ["query"]
                }
            }
        },
        {
            "type": "function",
            "function": {
                "name": "ask_human",
                "description": "Ask the human for input, clarification, or to provide a task description.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "question": {"type": "string", "description": "The question to ask the human"}
                    },
                    "required": ["question"]
                }
            }
        }
    ])
    return openai_tools

# Persistent shared MCP client so Chrome stays alive across cycle iterations
_shared_mcp_client = None

async def get_or_create_mcp_client(headless=False):
    global _shared_mcp_client
    if _shared_mcp_client is not None and getattr(_shared_mcp_client, 'server_process', None) is not None:
        try:
            if _shared_mcp_client.server_process.returncode is None:
                return _shared_mcp_client
        except Exception:
            pass
        await close_shared_mcp_client()
    
    send_log_to_ui("[System] Initializing Persistent Playwright MCP Agent...")
    client = MCPPlaywrightClient(headless=headless)
    await client.start()
    _shared_mcp_client = client
    return _shared_mcp_client

async def close_shared_mcp_client():
    global _shared_mcp_client
    if _shared_mcp_client:
        try:
            await _shared_mcp_client.close()
        except Exception:
            pass
        _shared_mcp_client = None

async def run_openai_with_mcp(client, model, prompt, system_prompt, headless=True):
    try:
        mcp_client = await get_or_create_mcp_client(headless=headless)
        send_log_to_ui("[System] Preparing browser session tools...")
        mcp_tools = await mcp_client.list_tools()
    except Exception as e:
        send_log_to_ui(f"[System] Stale session detected ({e}). Relaunching Playwright MCP...")
        await close_shared_mcp_client()
        mcp_client = await get_or_create_mcp_client(headless=headless)
        mcp_tools = await mcp_client.list_tools()
    
    if "[task_input.prompt]" in prompt:
        prompt = "The user has not provided a task description yet. Please use the ask_human tool to ask them what they want you to automate."

    openai_tools = format_mcp_to_openai_tools(mcp_tools)
    send_log_to_ui(f"[System] Active tools ready: {len(openai_tools)}.")
    
    runtime = AgentRuntime(client, model, mcp_client, openai_tools, send_log_to_ui)
    return await runtime.execute(prompt, system_prompt)
