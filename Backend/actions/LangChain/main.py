"""
LangChain Action Registry — slim router.
All logic lives in individual sub-action executor files.
"""
from .document_loader.executor import execute as document_loader
from .text_splitter.executor import execute as text_splitter
from .embeddings.executor import execute as embeddings
from .vector_retriever.executor import execute as vector_retriever
from .chat_memory.executor import execute as chat_memory
from .structured_output.executor import execute as structured_output


class LangChainActionRegistry:
    @staticmethod
    def execute_action(node_data: dict) -> dict:
        node_type = node_data.get("type")
        routes = {
            "document":           document_loader,
            "text_splitter":      text_splitter,
            "embeddings":         embeddings,
            "retriever":          vector_retriever,
            "memory":             chat_memory,
            "structured_output":  structured_output,
        }
        fn = routes.get(node_type)
        if not fn:
            return {"error": f"Unknown LangChain node type: '{node_type}'"}
        try:
            return fn(node_data)
        except Exception as e:
            return {"error": str(e)}
