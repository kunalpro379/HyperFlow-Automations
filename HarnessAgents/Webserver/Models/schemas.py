"""Pydantic schemas and event dataclasses for HarnessAgents Webserver."""
from __future__ import annotations

import time
from dataclasses import asdict, dataclass, field
from typing import Any, Dict, List, Optional
from pydantic import BaseModel


class ChatRequest(BaseModel):
    message: Optional[str] = None
    prompt: Optional[str] = None
    query: Optional[str] = None
    sessionId: Optional[str] = None
    model: Optional[str] = None
    activeWorkspace: Optional[str] = None
    activeCodeFile: Optional[str] = None

    def get_text(self) -> str:
        return (self.message or self.prompt or self.query or "").strip()


class ApprovalRequest(BaseModel):
    actionId: str
    decision: bool
    alwaysAllow: Optional[bool] = False
    answer: Optional[str] = None


class SessionCreateRequest(BaseModel):
    sessionId: Optional[str] = None
    title: Optional[str] = "New Hyperflow Task"
    model: Optional[str] = None


class HistorySaveRequest(BaseModel):
    messages: List[Dict[str, Any]]
    title: Optional[str] = None


class BrowserSelectorResolveRequest(BaseModel):
    query: str
    snapshot: Dict[str, Any]
    model: Optional[str] = None


class BrowserHealRequest(BaseModel):
    failedStep: Dict[str, Any]
    error: str = ""
    fingerprint: Optional[Dict[str, Any]] = None
    snapshot: Dict[str, Any]
    model: Optional[str] = None


class BrowserExploreStepRequest(BaseModel):
    goal: str
    history: List[Dict[str, Any]] = []
    snapshot: Dict[str, Any]
    model: Optional[str] = None


class SkillFindRequest(BaseModel):
    query: str = ""
    includeRemote: bool = True
    owner: str = ""


class SkillInstallRequest(BaseModel):
    source: str
    skillName: str = ""


class AdaptRunRequest(BaseModel):
    mode: str = "parallel"
    k: int = 1
    maxTasks: int = 1
    autoPromote: bool = False
    task: str = ""


class AdaptPromoteRequest(BaseModel):
    candidateDir: str
    reason: str = ""
    notes: str = ""


class AdaptRollbackRequest(BaseModel):
    version: Optional[str] = None


class RuntimeConfigUpdateRequest(BaseModel):
    updates: Dict[str, Any] = {}
    scope: str = "global"


class RosterUpdateRequest(BaseModel):
    roster: Dict[str, Dict[str, Any]] = {}
    scope: str = "global"


@dataclass
class AgentEvent:
    type: str
    data: Dict[str, Any]
    timestamp: float = field(default_factory=time.time)

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass
class HitlAction:
    id: str
    type: str
    title: str
    file_path: str
    status: str = "pending"
    diff_preview: str = ""
    command: str = ""
    risk: str = "WORKSPACE_WRITE"
    arguments: Dict[str, Any] = field(default_factory=dict)
    description: str = ""
    mode: str = "permission"
    question: str = ""
    options: List[str] = field(default_factory=list)
    tool_name: str = ""
    created_at: float = field(default_factory=time.time)

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)
