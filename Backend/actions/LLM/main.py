from .providers.openai_provider import execute_openai_call
from .providers.gemini_provider import execute_gemini_call
from .providers.groq_provider import execute_groq_call
from .providers.claude_provider import execute_claude_call
from .providers.azure_provider import execute_azure_call
from .providers.bedrock_provider import execute_bedrock_call

class LLMActionRegistry:
    @staticmethod
    def execute_action(node_data: dict) -> dict:
        """
        Main routing function for LLM actions.
        Routes to the correct provider based on configuration.
        """
        provider = node_data.get("provider", "openai").lower()
        
        if provider == "openai":
            return execute_openai_call(node_data)
        elif provider == "gemini":
            return execute_gemini_call(node_data)
        elif provider == "groq":
            return execute_groq_call(node_data)
        elif provider == "claude":
            return execute_claude_call(node_data)
        elif provider == "azure":
            return execute_azure_call(node_data)
        elif provider == "bedrock":
            return execute_bedrock_call(node_data)
        else:
            raise ValueError(f"Unknown LLM provider: {provider}")
