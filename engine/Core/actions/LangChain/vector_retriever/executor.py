"""
LangChain Vector Retriever executor.
Embeds a query and a document list into FAISS in-memory vector store,
then returns the top-k most semantically similar results.
"""
import json


def execute(data: dict) -> dict:
    api_key = data.get("apiKey", "")
    query = data.get("query", "")
    documents = data.get("documents", [])
    top_k = int(data.get("topK", 3))
    input_context = data.get("inputContext", {})

    # Resolve dynamic query
    if isinstance(query, str) and query.startswith("[") and query.endswith("]"):
        val = input_context.get(query[1:-1], query)
        query = val.get("content", str(val)) if isinstance(val, dict) else str(val)

    # Resolve dynamic documents list
    if isinstance(documents, str) and documents.startswith("[") and documents.endswith("]"):
        val = input_context.get(documents[1:-1], [])
        if isinstance(val, list):
            documents = val
        elif isinstance(val, dict):
            documents = list(val.values())
        else:
            documents = [str(val)]

    if not query:
        return {"error": "Query is required."}
    if not documents:
        return {"error": "Documents list is required. Pass directly or via [variable]."}
    if not api_key:
        return {"error": "OpenAI API key required for embeddings."}

    try:
        from langchain_openai import OpenAIEmbeddings
        from langchain_community.vectorstores import FAISS
        from langchain_core.documents import Document

        docs = [Document(page_content=str(d)) for d in documents if d]
        embeddings = OpenAIEmbeddings(openai_api_key=api_key)
        vector_store = FAISS.from_documents(docs, embeddings)
        results = vector_store.similarity_search(query, k=top_k)

        return {
            "success": True,
            "output": {
                "query": query,
                "retrieved_count": len(results),
                "results": [{"rank": i+1, "content": r.page_content} for i, r in enumerate(results)]
            }
        }
    except ImportError as e:
        return {"error": f"Missing dependency: {e}. Run: pip install langchain-openai langchain-community faiss-cpu"}
    except Exception as e:
        return {"error": f"Vector Retriever failed: {str(e)}"}
