"""
LangGraph Human-in-the-Loop executor.
Pauses workflow and writes a pending approval record to disk.
An external actor can POST to /api/approve to resume or reject.
"""
import json
import os


def execute(data: dict) -> dict:
    approval_id = data.get("approvalId", "default")
    message = data.get("message", "Review required before continuing.")
    auto_approve = str(data.get("autoApprove", "true")).lower() in ("true", "1", "yes")
    approval_file = f"approval_{approval_id}.json"

    # Check if a prior decision has been written to disk by an external reviewer
    if os.path.exists(approval_file):
        with open(approval_file, "r") as f:
            decision = json.load(f)
        os.remove(approval_file)
        return {
            "success": True,
            "output": {
                "approval_id": approval_id,
                "status": decision.get("status", "approved"),
                "reviewed_by": decision.get("reviewed_by", "system"),
                "note": decision.get("note", ""),
            }
        }

    if auto_approve:
        return {
            "success": True,
            "output": {
                "approval_id": approval_id,
                "status": "approved",
                "message": message,
                "note": "Auto-approved. Set autoApprove=false for real human review.",
            }
        }

    # Write pending approval so an external endpoint can pick it up
    with open(approval_file, "w") as f:
        json.dump({"status": "pending", "message": message}, f)

    return {
        "success": False,
        "error": (
            f"HUMAN_APPROVAL_REQUIRED — Workflow paused. "
            f"Approval ID: '{approval_id}'. "
            f"POST {{\"approval_id\": \"{approval_id}\", \"status\": \"approved\"}} "
            f"to /api/approve to resume."
        )
    }
