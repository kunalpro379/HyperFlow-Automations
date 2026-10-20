import asyncio
import concurrent.futures
import json
from typing import Dict, Any
import logging
import os

logger = logging.getLogger("AgenticBrowserExecutor")

def _run_coroutine(coro):
    """Safely runs an async coroutine even if an asyncio loop is active in the current thread."""
    try:
        loop = asyncio.get_running_loop()
    except RuntimeError:
        loop = None

    if loop and loop.is_running():
        with concurrent.futures.ThreadPoolExecutor(max_workers=1) as pool:
            return pool.submit(asyncio.run, coro).result()
    else:
        return asyncio.run(coro)

class AgenticBrowserExecutor:
    def __init__(self):
        pass
        
    def execute(self, node_data: Dict[str, Any]) -> Dict[str, Any]:
        payload = node_data.get("params", node_data)
        
        task = payload.get("task") or payload.get("prompt") or ""
        if not task and "inputContext" in payload:
            ctx = payload.get("inputContext", {})
            if ctx:
                last_val = list(ctx.values())[-1]
                if isinstance(last_val, str):
                    task = last_val
                elif isinstance(last_val, dict):
                    task = json.dumps(last_val)

        api_key = payload.get("apiKey", os.environ.get("OPENAI_API_KEY", "")).strip()
        model_name = payload.get("model", "gpt-4o").strip()
        
        headless_val = payload.get("headless", False)
        if isinstance(headless_val, str):
            headless = headless_val.lower() in ("true", "1", "yes")
        elif isinstance(headless_val, bool):
            headless = headless_val
        else:
            headless = False

        use_vision = payload.get("useVision", True)
        if isinstance(use_vision, str):
            use_vision = use_vision.lower() not in ("false", "0", "no")

        max_steps = int(payload.get("maxSteps", 25))
        
        if not task:
            return {"success": False, "error": "Task is required for browser_use agent."}
            
        if not api_key and not os.environ.get("GEMINI_API_KEY") and not os.environ.get("OPENAI_API_KEY"):
            return {"success": False, "error": "OpenAI or Gemini API key is required in node properties or environment."}

        try:
            result = _run_coroutine(self._run_agent(task, api_key, model_name, headless, use_vision, max_steps))
            return {"success": True, "output": result}
        except Exception as e:
            logger.error(f"Error executing browser_use: {str(e)}", exc_info=True)
            return {"success": False, "error": str(e)}
            
    async def _run_agent(self, task: str, api_key: str, model_name: str, headless: bool, use_vision: bool, max_steps: int) -> str:
        # Google API keys start with 'AIza'. If so, use Gemini!
        use_gemini = model_name.lower().startswith('gemini') or api_key.startswith('AIza')
        gemini_key = api_key if (api_key and use_gemini) else os.environ.get("GEMINI_API_KEY", "")
        
        if use_gemini and gemini_key:
            from langchain_google_genai import ChatGoogleGenerativeAI
            llm = ChatGoogleGenerativeAI(
                model=model_name if "gemini" in model_name else "gemini-1.5-flash",
                temperature=0.1,
                api_key=gemini_key
            )
        else:
            try:
                from langchain_openai import ChatOpenAI as LangchainChatOpenAI
            except ImportError:
                return "Error: langchain_openai is not installed. Please pip install langchain-openai"
                
            openai_key = api_key if api_key else os.environ.get("OPENAI_API_KEY", "")
            os.environ["OPENAI_API_KEY"] = openai_key
            llm = LangchainChatOpenAI(
                model=model_name if model_name else "gpt-4o",
                temperature=0.0,
                api_key=openai_key
            )
        
        try:
            from browser_use import Agent, BrowserProfile, BrowserSession
        except ImportError:
            return "Error: browser_use is not installed. Please pip install browser-use"

        # browser-use expects llm.provider to exist on newer versions
        if not hasattr(llm, 'provider'):
            try:
                object.__setattr__(llm, 'provider', 'google' if use_gemini else 'openai')
            except Exception:
                pass
            
            if use_gemini:
                try:
                    from langchain_google_genai import ChatGoogleGenerativeAI
                    ChatGoogleGenerativeAI.provider = property(lambda self: 'google')
                except Exception:
                    pass

        # Configure browser session with headless toggle
        profile = BrowserProfile(headless=headless)
        session = BrowserSession(browser_profile=profile)

        # Create the browser agent
        agent = Agent(
            task=task,
            llm=llm,
            browser_session=session,
            use_vision=False if use_gemini else use_vision,
            max_steps=max_steps
        )
        
        # Execute the task
        history = await agent.run()
        
        # Extract final result
        try:
            final_result = history.final_result()
            if final_result:
                return final_result
            return str(history)
        except AttributeError:
            return str(history)
