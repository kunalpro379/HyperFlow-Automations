import logging
import os
from typing import Dict, Any

try:
    from deepagents import create_deep_agent
except ImportError:
    create_deep_agent = None

logger = logging.getLogger("DeepAgentExecutor")

def execute(node_data: Dict[str, Any]) -> Dict[str, Any]:
    return DeepAgentExecutor().execute(node_data)

class DeepAgentExecutor:
    def __init__(self):
        pass

    def execute(self, node_data: Dict[str, Any]) -> Dict[str, Any]:
        payload = node_data.get("params", node_data)
        model_name = payload.get("model", "google_genai:gemini-3.6-flash")
        api_key = payload.get("apiKey", "")
        system_prompt = payload.get("systemPrompt", "You are an expert researcher. Conduct thorough research and write a polished report.")
        task = payload.get("task", "")
        
        if not task:
            # Fallback if the user pipes it in as an input edge
            inputs = payload.get("inputs", {})
            if isinstance(inputs, dict):
                # take first value
                if inputs:
                    task = list(inputs.values())[0]
            elif isinstance(inputs, str):
                task = inputs
                
        if not task:
            return {"success": False, "error": "Task or input is required for Deep Agent."}

        # Internet search tool
        # We will use google_search as the default if it's a google model, or fallback to tavily if provided.
        # But per the docs, we can just pass {"google_search": {}} or {"type": "web_search"}
        
        internet_search = {"google_search": {}}
        if "openai" in model_name.lower():
            internet_search = {"type": "web_search"}
        elif "anthropic" in model_name.lower():
            internet_search = {"type": "web_search_20260209", "name": "web_search"}
            
        # Set API Keys based on the model prefix
        if "openai" in model_name.lower():
            os.environ["OPENAI_API_KEY"] = api_key
        elif "anthropic" in model_name.lower():
            os.environ["ANTHROPIC_API_KEY"] = api_key
        else:
            os.environ["GOOGLE_API_KEY"] = api_key

        if not create_deep_agent:
            return {"success": False, "error": "deepagents package is not installed. Please install deepagents (Python >= 3.11)."}

        try:
            agent = create_deep_agent(
                model=model_name,
                tools=[internet_search],
                system_prompt=system_prompt,
            )
            
            # Invoke the agent
            result = agent.invoke({"messages": [{"role": "user", "content": str(task)}]})
            
            # Extract final response
            final_message = result["messages"][-1].content
            return {"success": True, "data": final_message}
            
        except Exception as e:
            logger.error(f"Error executing Deep Agent: {str(e)}")
            return {"success": False, "error": str(e)}
