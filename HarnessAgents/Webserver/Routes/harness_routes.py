"""FastAPI router exposing all HarnessAgents endpoints."""
from __future__ import annotations

from fastapi import APIRouter, Request

from Webserver.Controller.harness_controller import HarnessController
from Webserver.Models.schemas import (
    ApprovalRequest,
    ChatRequest,
    HistorySaveRequest,
    SessionCreateRequest,
)


def create_harness_router(controller: HarnessController) -> APIRouter:
    router = APIRouter()

    @router.get("/harness/status")
    @router.get("/api/harness/status")
    def status():
        return controller.get_status()

    @router.get("/harness/sandbox")
    @router.get("/api/harness/sandbox")
    def sandbox():
        return controller.get_sandbox()

    @router.post("/harness/approval")
    @router.post("/api/harness/approval")
    def approval(payload: ApprovalRequest):
        return controller.submit_approval(payload)

    @router.get("/harness/stream")
    @router.get("/api/harness/stream")
    async def stream():
        return await controller.stream_events()

    @router.post("/harness/chat")
    @router.post("/api/harness/chat")
    async def chat(request: Request, payload: ChatRequest):
        return await controller.handle_chat(request, payload)

    @router.get("/harness/sessions")
    @router.get("/api/harness/sessions")
    def list_sessions():
        return controller.list_sessions()

    @router.post("/harness/sessions")
    @router.post("/api/harness/sessions")
    def create_session(payload: SessionCreateRequest):
        return controller.create_session(payload)

    @router.delete("/harness/sessions/{session_id}")
    @router.delete("/api/harness/sessions/{session_id}")
    def delete_session(session_id: str):
        return controller.delete_session(session_id)

    @router.get("/harness/history/{session_id}")
    @router.get("/api/harness/history/{session_id}")
    def get_history(session_id: str):
        return controller.get_history(session_id)

    @router.post("/harness/history/{session_id}")
    @router.post("/api/harness/history/{session_id}")
    def save_history(session_id: str, payload: HistorySaveRequest):
        return controller.save_history(session_id, payload)

    @router.get("/health")
    def health():
        return controller.health()

    return router
