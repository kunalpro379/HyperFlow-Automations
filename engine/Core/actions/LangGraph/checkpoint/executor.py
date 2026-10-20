"""
LangGraph Checkpoint / Persistence executor.
Saves and loads workflow state snapshots to/from disk (JSON).
Equivalent to LangGraph's MemorySaver / SqliteSaver checkpointing.
"""
import json
import os
from datetime import datetime

CHECKPOINT_DIR = "checkpoints"


def _ensure_dir():
    os.makedirs(CHECKPOINT_DIR, exist_ok=True)


def execute(data: dict) -> dict:
    operation = data.get("operation", "save")  # save | load | list | delete
    checkpoint_id = data.get("checkpointId", "default")
    input_context = data.get("inputContext", {})
    checkpoint_file = os.path.join(CHECKPOINT_DIR, f"{checkpoint_id}.json")

    _ensure_dir()

    try:
        if operation == "save":
            payload = {
                "checkpoint_id": checkpoint_id,
                "timestamp": datetime.utcnow().isoformat() + "Z",
                "state": input_context
            }
            with open(checkpoint_file, "w") as f:
                json.dump(payload, f, indent=2)
            return {
                "success": True,
                "output": {
                    "saved": checkpoint_id,
                    "timestamp": payload["timestamp"],
                    "keys": list(input_context.keys())
                }
            }

        elif operation == "load":
            if not os.path.exists(checkpoint_file):
                return {"error": f"No checkpoint found with ID '{checkpoint_id}'."}
            with open(checkpoint_file, "r") as f:
                payload = json.load(f)
            return {
                "success": True,
                "output": {
                    "checkpoint_id": checkpoint_id,
                    "timestamp": payload.get("timestamp"),
                    "state": payload.get("state", {})
                }
            }

        elif operation == "list":
            files = [f.replace(".json", "") for f in os.listdir(CHECKPOINT_DIR) if f.endswith(".json")]
            return {"success": True, "output": {"checkpoints": files, "count": len(files)}}

        elif operation == "delete":
            if os.path.exists(checkpoint_file):
                os.remove(checkpoint_file)
                return {"success": True, "output": {"deleted": checkpoint_id}}
            return {"error": f"Checkpoint '{checkpoint_id}' not found."}

        else:
            return {"error": f"Unknown operation '{operation}'. Use: save | load | list | delete"}

    except Exception as e:
        return {"error": f"Checkpoint failed: {str(e)}"}
