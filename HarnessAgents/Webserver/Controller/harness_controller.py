"""Controller layer for HarnessAgents Webserver."""
from __future__ import annotations

import json
import time
from fastapi import Request
from fastapi.responses import StreamingResponse

from Webserver.Models.schemas import (
    ApprovalRequest,
    ChatRequest,
    HistorySaveRequest,
    SessionCreateRequest,
)
from Webserver.Services.harness_service import HarnessService


class HarnessController:
    def __init__(self, service: HarnessService):
        self.service = service

    def get_status(self):
        return {
            "status": "online",
            "service": "Hyperflow.HarnessAgents.Webserver",
            "currentModel": self.service.current_model,
            "currentSandbox": self.service.current_sandbox,
            "workspace": str(self.service.workspace),
            "sessionId": self.service.repo.active_session_id,
            "activeSessions": len(self.service.repo.list_sessions()),
        }

    def get_sandbox(self):
        return {
            "kind": self.service.current_sandbox,
            "workspace": str(self.service.workspace),
            "limits": {"timeout_s": 180, "memory_mb": 2048, "network": True},
        }

    def submit_approval(self, payload: ApprovalRequest):
        ok = self.service.submit_hitl_decision(
            payload.actionId,
            payload.decision,
            always_allow=bool(payload.alwaysAllow),
            answer=payload.answer,
        )
        return {
            "success": ok,
            "actionId": payload.actionId,
            "decision": "accepted" if payload.decision else "rejected",
            "alwaysAllowed": bool(payload.alwaysAllow),
        }

    async def stream_events(self):
        return StreamingResponse(
            self.service.stream_events(),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "X-Accel-Buffering": "no",
            },
        )

    async def handle_chat(self, request: Request, payload: ChatRequest):
        session_id = payload.sessionId or self.service.repo.active_session_id
        accept_header = request.headers.get("accept", "")
        msg_text = payload.get_text()

        if "text/event-stream" in accept_header:
            async def generator():
                try:
                    async for chunk in self.service.send_message_async(
                        msg_text, session_id=session_id, model_name=payload.model
                    ):
                        yield chunk
                    yield "data: [DONE]\n\n"
                except Exception as e:
                    yield f"data: {json.dumps({'type': 'error', 'data': {'message': str(e)}})}\n\n"

            return StreamingResponse(
                generator(),
                media_type="text/event-stream",
                headers={
                    "Cache-Control": "no-cache",
                    "Connection": "keep-alive",
                    "X-Accel-Buffering": "no",
                },
            )

        accumulated_text = ""
        async for chunk in self.service.send_message_async(
            msg_text, session_id=session_id, model_name=payload.model
        ):
            if chunk.startswith("data:"):
                body = chunk[5:].strip()
                if body and body != "[DONE]":
                    try:
                        ev = json.loads(body)
                        if ev.get("type") == "final":
                            accumulated_text = ev.get("data", {}).get("text", "")
                        elif ev.get("type") == "message_chunk":
                            accumulated_text += ev.get("data", {}).get("chunk", "")
                    except Exception:
                        pass

        return {
            "success": True,
            "reply": accumulated_text or "Task execution finished.",
            "sessionId": session_id,
            "model": payload.model or self.service.current_model,
        }

    def list_sessions(self):
        return {
            "success": True,
            "activeSessionId": self.service.repo.active_session_id,
            "sessions": self.service.repo.list_sessions(),
        }

    def create_session(self, payload: SessionCreateRequest):
        sid = self.service.repo.create_or_update_session(
            payload.sessionId, title=payload.title, model=payload.model or self.service.current_model
        )
        return {"success": True, "sessionId": sid, "session": self.service.repo.list_sessions().get(sid)}

    def delete_session(self, session_id: str):
        active_sid = self.service.repo.delete_session(session_id)
        return {"success": True, "activeSessionId": active_sid}

    def get_history(self, session_id: str):
        return {"success": True, "history": self.service.repo.get_history(session_id)}

    def save_history(self, session_id: str, payload: HistorySaveRequest):
        self.service.repo.save_history(session_id, payload.messages, title=payload.title)
        return {"success": True, "count": len(self.service.repo.get_history(session_id))}

    def health(self):
        return {"status": "ok", "service": "Hyperflow.HarnessAgents.Webserver", "timestamp": time.time()}
