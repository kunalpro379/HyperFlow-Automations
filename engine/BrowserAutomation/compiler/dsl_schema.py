"""Deterministic Workflow DSL & Site Profile schemas."""
from dataclasses import dataclass, field, asdict
from datetime import datetime
from typing import Any, Dict, List, Optional


@dataclass
class WorkflowStep:
    id: str
    action: str
    selector: str = ""
    fallback_selectors: List[str] = field(default_factory=list)
    value: Any = None
    url: str = ""
    key: str = ""
    label: str = ""
    fingerprint: Dict[str, Any] = field(default_factory=dict)
    wait_before: Optional[Dict[str, Any]] = None
    assertion: Optional[Dict[str, Any]] = None

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass
class WorkflowDSL:
    id: str
    name: str
    version: str = "1.0.0"
    website: str = ""
    execution_mode: str = "deterministic"
    llm_required: bool = False
    inputs: Dict[str, Any] = field(default_factory=dict)
    steps: List[WorkflowStep] = field(default_factory=list)
    created_at: str = field(default_factory=lambda: datetime.utcnow().isoformat() + "Z")

    def to_dict(self) -> Dict[str, Any]:
        data = asdict(self)
        data["steps"] = [s.to_dict() for s in self.steps]
        return data


@dataclass
class SiteProfile:
    site_id: str
    domain: str
    preferred_strategies: List[str] = field(default_factory=lambda: ["test_id", "role", "label", "id", "aria"])
    wait_strategies: List[str] = field(default_factory=lambda: ["element_visible", "network_idle"])
    learned_locators: Dict[str, Dict[str, Any]] = field(default_factory=dict)
    updated_at: str = field(default_factory=lambda: datetime.utcnow().isoformat() + "Z")

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)
