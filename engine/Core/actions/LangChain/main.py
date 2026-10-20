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
from .DeepAgents.deep_agent import execute as deep_agent
from .DeepAgents.managed_deep_agent import execute as managed_deep_agent
from .DeepAgents.mda_middleware import execute as mda_middleware
from .DeepAgents.mda_memory import execute as mda_memory
from .DeepAgents.mda_sandbox import execute as mda_sandbox
from .DeepAgents.mda_identity import execute as mda_identity
from .DeepAgents.mda_channel_slack import execute as mda_channel_slack
from .DeepAgents.mda_channel_http import execute as mda_channel_http
from .DeepAgents.mda_interrupt import execute as mda_interrupt
from .DeepAgents.mda_schedule import execute as mda_schedule
from .DeepAgents.mda_eval import execute as mda_eval
from .DeepAgents.mda_runtime import execute as mda_runtime
from .DeepAgents.mda_mcp_endpoint import execute as mda_mcp_endpoint
from .DeepAgents.mda_tools import execute as mda_tools
from .DeepAgents.mda_backends import execute as mda_backends
from .DeepAgents.mda_permissions import execute as mda_permissions
from .DeepAgents.mda_multimodal import execute as mda_multimodal
from .DeepAgents.mda_sandboxes import execute as mda_sandboxes
from .DeepAgents.mda_interpreters import execute as mda_interpreters
from .DeepAgents.mda_event_streaming import execute as mda_event_streaming
from .DeepAgents.mda_streaming import execute as mda_streaming
from .DeepAgents.mda_skills import execute as mda_skills
from .DeepAgents.mda_memory import execute as mda_memory
from .DeepAgents.mda_retrieval import execute as mda_retrieval
from .DeepAgents.mda_context_engineering import execute as mda_context_engineering
from .DeepAgents.mda_profiles import execute as mda_profiles
from .DeepAgents.mda_subagents import execute as mda_subagents
from .DeepAgents.mda_human_in_the_loop import execute as mda_human_in_the_loop
from .DeepAgents.mda_rubrics import execute as mda_rubrics
from .DeepAgents.mda_middleware_custom import execute as mda_middleware_custom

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
            "deep_agent":         deep_agent,
            "managed_deep_agent": managed_deep_agent,
            "mda_middleware":     mda_middleware,
            "mda_memory":         mda_memory,
            "mda_sandbox":        mda_sandbox,
            "mda_identity":       mda_identity,
            "mda_channel_slack":  mda_channel_slack,
            "mda_channel_http":   mda_channel_http,
            "mda_interrupt":      mda_interrupt,
            "mda_schedule":       mda_schedule,
            "mda_eval":           mda_eval,
            "mda_runtime":        mda_runtime,
            "mda_mcp_endpoint":   mda_mcp_endpoint,
            "mda_tools":          mda_tools,
            "mda_backends":       mda_backends,
            "mda_permissions":    mda_permissions,
            "mda_multimodal":     mda_multimodal,
            "mda_sandboxes":      mda_sandboxes,
            "mda_interpreters":   mda_interpreters,
            "mda_event_streaming": mda_event_streaming,
            "mda_streaming":      mda_streaming,
            "mda_skills":         mda_skills,
            "mda_memory":         mda_memory,
            "mda_retrieval":      mda_retrieval,
            "mda_context_engineering": mda_context_engineering,
            "mda_profiles":       mda_profiles,
            "mda_subagents":      mda_subagents,
            "mda_human_in_the_loop": mda_human_in_the_loop,
            "mda_rubrics":        mda_rubrics,
            "mda_middleware_custom": mda_middleware_custom,
        }
        fn = routes.get(node_type)
        if not fn:
            return {"error": f"Unknown LangChain node type: '{node_type}'"}
        try:
            return fn(node_data)
        except Exception as e:
            return {"error": str(e)}
