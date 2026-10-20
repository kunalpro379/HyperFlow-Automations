"""
LangGraph Subagent (Worker Agent) executor.
Runs an LLM with the user-defined task and system prompt using LangChain.
Supports: OpenAI, Anthropic, Gemini, Groq
"""
import json


def execute(data: dict) -> dict:
    api_key = data.get("apiKey", "")
    provider = data.get("provider", "openai").lower()
    model = data.get("model", "gpt-4o-mini")
    task = data.get("task", "")
    system_prompt = data.get("systemPrompt", "You are a helpful AI assistant.")
    input_context = data.get("inputContext", {})

    # Resolve dynamic task variable
    if isinstance(task, str) and task.startswith("[") and task.endswith("]"):
        val = input_context.get(task[1:-1], task)
        task = val if isinstance(val, str) else json.dumps(val)

    if not task:
        return {"error": "Task is required for the Subagent node."}
    if not api_key:
        return {"error": f"API key required for provider '{provider}'."}

    try:
        from langchain_core.messages import HumanMessage, SystemMessage

        if provider == "openai":
            from langchain_openai import ChatOpenAI
            llm = ChatOpenAI(model=model, api_key=api_key, temperature=0)
        elif provider in ("anthropic", "claude"):
            from langchain_anthropic import ChatAnthropic
            llm = ChatAnthropic(model=model, api_key=api_key)
        elif provider in ("gemini", "google"):
            from langchain_google_genai import ChatGoogleGenerativeAI
            llm = ChatGoogleGenerativeAI(model=model, google_api_key=api_key)
        elif provider == "groq":
            from langchain_groq import ChatGroq
            llm = ChatGroq(model=model, api_key=api_key)
        else:
            return {"error": f"Unsupported provider '{provider}'. Use: openai, anthropic, gemini, groq"}

        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=f"Workflow context:\n{json.dumps(input_context, indent=2)}\n\nTask: {task}")
        ]
        response = llm.invoke(messages)
        return {
            "success": True,
            "output": {
                "agent_response": response.content,
                "task": task,
                "model": model,
                "provider": provider
            }
        }
    except ImportError as e:
        return {"error": f"Missing dependency: {e}. Run: pip install langchain-openai langchain-anthropic langchain-google-genai langchain-groq"}
    except Exception as e:
        return {"error": f"Subagent failed: {str(e)}"}
