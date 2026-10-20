"""
LangGraph Store executor.
Provides cross-thread, long-term memory for user preferences, shared facts, and knowledge.
Supports namespaces, key-value storage, and semantic/keyword search.
Persists data to disk in JSON format.
"""
import json
import os
import time
from datetime import datetime
from typing import Dict, Any, List

STORE_FILE = "data/langgraph_store.json"

def _load_store() -> dict:
    os.makedirs("data", exist_ok=True)
    if os.path.exists(STORE_FILE):
        try:
            with open(STORE_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return {"items": {}}
    return {"items": {}}

def _save_store(store: dict):
    os.makedirs("data", exist_ok=True)
    with open(STORE_FILE, "w", encoding="utf-8") as f:
        json.dump(store, f, indent=2)

def _normalize_ns(ns) -> str:
    if isinstance(ns, list) or isinstance(ns, tuple):
        return "/".join(str(x) for x in ns)
    return str(ns or "default")

def execute(data: dict) -> dict:
    operation = data.get("operation", "put").lower()  # put | get | search | delete | list_namespaces
    namespace = _normalize_ns(data.get("namespace", "memories"))
    key = str(data.get("key", "item_1"))
    value = data.get("value", {})
    query = data.get("query", "")
    limit = int(data.get("limit", 10))
    input_context = data.get("inputContext", {})

    # If value is string and references context variable
    if isinstance(value, str) and value.startswith("[") and value.endswith("]"):
        value = input_context.get(value[1:-1], value)

    store = _load_store()
    items = store.setdefault("items", {})

    try:
        if operation == "put":
            # If value is a plain string, wrap as dict or keep string
            val_to_save = value if isinstance(value, (dict, list)) else {"content": str(value)}
            item_id = f"{namespace}:{key}"
            now = datetime.utcnow().isoformat() + "Z"
            
            items[item_id] = {
                "key": key,
                "namespace": namespace,
                "value": val_to_save,
                "created_at": items.get(item_id, {}).get("created_at", now),
                "updated_at": now
            }
            _save_store(store)
            return {
                "success": True,
                "output": {
                    "stored_key": key,
                    "namespace": namespace,
                    "item": items[item_id]
                }
            }

        elif operation == "get":
            item_id = f"{namespace}:{key}"
            item = items.get(item_id)
            if not item:
                return {"error": f"Item '{key}' not found in namespace '{namespace}'."}
            return {"success": True, "output": item}

        elif operation == "search":
            results = []
            q_lower = query.lower().strip()
            
            for item_id, item in items.items():
                # Namespace prefix match
                if item["namespace"].startswith(namespace):
                    val_str = json.dumps(item["value"]).lower()
                    if not q_lower or q_lower in val_str or q_lower in item["key"].lower():
                        results.append(item)

            # Sort by updated_at descending
            results.sort(key=lambda x: x.get("updated_at", ""), reverse=True)
            results = results[:limit]

            return {
                "success": True,
                "output": {
                    "count": len(results),
                    "query": query,
                    "results": results
                }
            }

        elif operation == "delete":
            item_id = f"{namespace}:{key}"
            if item_id in items:
                del items[item_id]
                _save_store(store)
                return {"success": True, "output": {"deleted": key, "namespace": namespace}}
            return {"error": f"Item '{key}' not found in namespace '{namespace}'."}

        elif operation == "list_namespaces":
            all_ns = sorted(list(set(item["namespace"] for item in items.values())))
            return {"success": True, "output": {"namespaces": all_ns, "count": len(all_ns)}}

        else:
            return {"error": f"Unknown operation '{operation}'. Supported: put, get, search, delete, list_namespaces"}

    except Exception as e:
        return {"error": f"Store operation failed: {str(e)}"}
