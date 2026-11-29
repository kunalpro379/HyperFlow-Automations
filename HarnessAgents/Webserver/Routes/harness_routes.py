"""FastAPI router exposing all HarnessAgents endpoints."""
from __future__ import annotations

from fastapi import APIRouter, Request

from Webserver.Controller.harness_controller import HarnessController
from Webserver.Models.schemas import (
    AdaptPromoteRequest,
    AdaptRollbackRequest,
    AdaptRunRequest,
    ApprovalRequest,
    BrowserExploreStepRequest,
    BrowserHealRequest,
    BrowserSelectorResolveRequest,
    ChatRequest,
    HistorySaveRequest,
    RosterUpdateRequest,
    RuntimeConfigUpdateRequest,
    SessionCreateRequest,
    SkillFindRequest,
    SkillInstallRequest,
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

    @router.post("/harness/sandbox")
    @router.post("/api/harness/sandbox")
    async def set_sandbox(request: Request):
        return await controller.set_sandbox(request)

    @router.get("/harness/subsystems")
    @router.get("/api/harness/subsystems")
    def subsystems():
        return controller.get_subsystems()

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

    @router.post("/harness/browser/resolve-selector")
    @router.post("/api/harness/browser/resolve-selector")
    def browser_resolve_selector(payload: BrowserSelectorResolveRequest):
        return controller.resolve_browser_selector(payload)

    @router.post("/harness/browser/heal")
    @router.post("/api/harness/browser/heal")
    def browser_heal(payload: BrowserHealRequest):
        return controller.heal_browser_step(payload)

    @router.post("/harness/browser/explore-step")
    @router.post("/api/harness/browser/explore-step")
    def browser_explore_step(payload: BrowserExploreStepRequest):
        return controller.explore_browser_step(payload)

    @router.get("/harness/skills")
    @router.get("/api/harness/skills")
    def list_skills():
        return controller.list_skills()

    @router.post("/harness/skills/find")
    @router.post("/api/harness/skills/find")
    def find_skills(payload: SkillFindRequest):
        return controller.find_skills(payload)

    @router.post("/harness/skills/install")
    @router.post("/api/harness/skills/install")
    def install_skill(payload: SkillInstallRequest):
        return controller.install_skill(payload)

    @router.get("/harness/adapt/status")
    @router.get("/api/harness/adapt/status")
    def get_adapt_status():
        return controller.get_adapt_status()

    @router.get("/harness/adapt/library")
    @router.get("/api/harness/adapt/library")
    def get_adapt_library():
        return controller.get_adapt_library()

    @router.post("/harness/adapt/run")
    @router.post("/api/harness/adapt/run")
    def start_adapt_sweep(payload: AdaptRunRequest):
        return controller.start_adapt_sweep(payload)

    @router.post("/harness/adapt/promote")
    @router.post("/api/harness/adapt/promote")
    def promote_adapt_candidate(payload: AdaptPromoteRequest):
        return controller.promote_adapt_candidate(payload)

    @router.post("/harness/adapt/rollback")
    @router.post("/api/harness/adapt/rollback")
    def rollback_adapt(payload: AdaptRollbackRequest):
        return controller.rollback_adapt(payload)

    @router.get("/harness/config")
    @router.get("/api/harness/config")
    def get_config():
        return controller.get_config()

    @router.post("/harness/config")
    @router.post("/api/harness/config")
    def update_config(payload: RuntimeConfigUpdateRequest):
        return controller.update_config(payload)

    @router.get("/harness/config/roster")
    @router.get("/api/harness/config/roster")
    def get_roster():
        return controller.get_roster()

    @router.post("/harness/config/roster")
    @router.post("/api/harness/config/roster")
    def update_roster(payload: RosterUpdateRequest):
        return controller.update_roster(payload)

    @router.get("/health")
    def health():
        return controller.health()

    return router
