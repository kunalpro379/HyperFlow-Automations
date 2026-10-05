"""
LangChain Structured Output executor.
Forces an LLM to return JSON conforming to a user-defined schema.
Uses OpenAI function calling / JSON mode under the hood.
"""
import json


def execute(data: dict) -> dict:
    api_key = data.get("apiKey", "")
    provider = data.get("provider", "openai")
    model = data.get("model", "gpt-4o-mini")
    prompt = data.get("prompt", "")
    schema_raw = data.get("schema", "{}")   # JSON string of expected output schema
    input_context = data.get("inputContext", {})

    # Resolve dynamic prompt
    if isinstance(prompt, str) and prompt.startswith("[") and prompt.endswith("]"):
        val = input_context.get(prompt[1:-1], prompt)
        prompt = val if isinstance(val, str) else json.dumps(val)

    if not prompt:
        return {"error": "Prompt is required for Structured Output node."}
    if not api_key:
        return {"error": "API key required."}

    # Parse schema
    try:
        schema = json.loads(schema_raw) if isinstance(schema_raw, str) else schema_raw
    except:
        schema = {}

    schema_desc = json.dumps(schema, indent=2) if schema else "Return valid JSON."

    system_prompt = (
        "You are a data extraction assistant. "
        "Always respond with ONLY valid JSON that matches the schema provided. "
        "Do not include any explanation or markdown code blocks.\n\n"
        f"Required output schema:\n{schema_desc}"
    )

    try:
        from langchain_core.messages import HumanMessage, SystemMessage

        if provider == "openai":
            from langchain_openai import ChatOpenAI
            llm = ChatOpenAI(model=model, api_key=api_key, temperature=0, model_kwargs={"response_format": {"type": "json_object"}})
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
            return {"error": f"Unsupported provider '{provider}'."}

        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=f"Context:\n{json.dumps(input_context, indent=2)}\n\nExtract: {prompt}")
        ]
        response = llm.invoke(messages)

        # Try to parse the response as JSON
        try:
            parsed = json.loads(response.content)
            return {"success": True, "output": {"structured": parsed, "raw": response.content}}
        except json.JSONDecodeError:
            return {"success": True, "output": {"raw": response.content, "note": "Response was not valid JSON. Check your schema."}}

    except ImportError as e:
        return {"error": f"Missing dependency: {e}."}
    except Exception as e:
        return {"error": f"Structured Output failed: {str(e)}"}
