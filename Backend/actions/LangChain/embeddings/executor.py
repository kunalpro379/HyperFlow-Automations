"""
LangChain Embeddings Generator executor.
Generates vector embeddings for a list of texts using OpenAI embeddings.
"""
import json


def execute(data: dict) -> dict:
    api_key = data.get("apiKey", "")
    provider = data.get("provider", "openai")
    texts_input = data.get("texts", "")
    input_context = data.get("inputContext", {})

    # Resolve dynamic variable
    if isinstance(texts_input, str) and texts_input.startswith("[") and texts_input.endswith("]"):
        val = input_context.get(texts_input[1:-1], texts_input)
        if isinstance(val, list):
            texts = val
        elif isinstance(val, dict):
            texts = [str(v) for v in val.values()]
        else:
            texts = [str(val)]
    elif isinstance(texts_input, list):
        texts = texts_input
    else:
        texts = [str(texts_input)] if texts_input else []

    if not texts:
        return {"error": "No texts provided. Pass a list or use [variable]."}
    if not api_key:
        return {"error": f"API key required for embeddings provider '{provider}'."}

    try:
        if provider == "openai":
            from langchain_openai import OpenAIEmbeddings
            embedder = OpenAIEmbeddings(openai_api_key=api_key)
        else:
            return {"error": f"Unsupported embeddings provider '{provider}'. Currently supported: openai"}

        vectors = embedder.embed_documents(texts)
        return {
            "success": True,
            "output": {
                "provider": provider,
                "total_texts": len(texts),
                "vector_dimension": len(vectors[0]) if vectors else 0,
                "embeddings": [
                    {"text": t[:80] + "..." if len(t) > 80 else t, "vector_preview": v[:5]}
                    for t, v in zip(texts, vectors)
                ]
            }
        }
    except ImportError as e:
        return {"error": f"Missing dependency: {e}. Run: pip install langchain-openai"}
    except Exception as e:
        return {"error": f"Embeddings generation failed: {str(e)}"}
