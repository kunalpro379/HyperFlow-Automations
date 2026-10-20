import logging
import os
import importlib.util
from typing import Dict, Any
from pathlib import Path

logger = logging.getLogger("ManagedDeepAgentExecutor")

def execute(node_data: Dict[str, Any]) -> Dict[str, Any]:
    return ManagedDeepAgentExecutor().execute(node_data)

class ManagedDeepAgentExecutor:
    def __init__(self):
        pass

    def execute(self, node_data: Dict[str, Any]) -> Dict[str, Any]:
        payload = node_data.get("params", node_data)
        model_name = payload.get("model", "google_genai:gemini-3.6-flash")
        api_key = payload.get("apiKey", "")
        task = payload.get("task", "")
        
        if not task:
            inputs = payload.get("inputs", {})
            if isinstance(inputs, dict):
                if inputs:
                    task = list(inputs.values())[0]
            elif isinstance(inputs, str):
                task = inputs
                
        if not task:
            return {"success": False, "error": "Task or input is required for Managed Deep Agent."}

        # Set API Keys based on the model prefix
        if "openai" in model_name.lower():
            os.environ["OPENAI_API_KEY"] = api_key
        elif "anthropic" in model_name.lower():
            os.environ["ANTHROPIC_API_KEY"] = api_key
        else:
            os.environ["GOOGLE_API_KEY"] = api_key

        try:
            # Load agent.py dynamically
            current_dir = Path(__file__).parent
            agent_file = current_dir / "agent.py"
            
            if not agent_file.exists():
                return {"success": False, "error": "agent.py not found in managed_deep_agent directory."}
                
            spec = importlib.util.spec_from_file_location("mda_agent", agent_file)
            mda_module = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(mda_module)
            
            if not hasattr(mda_module, "agent"):
                return {"success": False, "error": "agent object not found in agent.py"}
                
            agent = mda_module.agent
            
            # Invoke the agent
            result = agent.invoke({"messages": [{"role": "user", "content": str(task)}]})
            
            # Extract final response
            final_message = result["messages"][-1].content
            return {"success": True, "data": final_message}
            
        except Exception as e:
            logger.error(f"Error executing Managed Deep Agent: {str(e)}")
            return {"success": False, "error": str(e)}
