"""
Base adapter interface for all runtime implementations.
Common contract for browser, desktop, memory, replay, and evaluation runtimes.
"""

from typing import Any, Dict, List, Optional, Protocol
from dataclasses import dataclass
from enum import Enum


class RuntimeCategory(str, Enum):
    """Runtime category"""
    BROWSER = "browser"
    DESKTOP = "desktop"
    VISUAL_TEST = "visual_test"
    MEMORY = "memory"
    REPLAY = "replay"
    SANDBOX = "sandbox"
    EVALUATION = "evaluation"
    PLANNER = "planner"


class ObservationType(str, Enum):
    """Type of observation returned"""
    SCREENSHOT = "screenshot"
    ACCESSIBILITY_TREE = "accessibility_tree"
    DOM_SNAPSHOT = "dom_snapshot"
    ACTIVITY_LOG = "activity_log"
    STRUCTURED_DATA = "structured_data"


@dataclass
class ActionRequest:
    """Universal action request across all runtimes"""
    
    session_id: str
    action_type: str  # click, type, navigate, execute, etc.
    target: Optional[Dict[str, Any]] = None  # locator, element selector, etc.
    arguments: Dict[str, Any] = None
    timeout_ms: int = 30000
    retry_on_failure: bool = True
    
    def __post_init__(self):
        if self.arguments is None:
            self.arguments = {}


@dataclass
class ActionResult:
    """Universal action result across all runtimes"""
    
    success: bool
    runtime_id: str
    category: RuntimeCategory
    observation_type: ObservationType
    data: Dict[str, Any]  # screenshot, DOM, activity, metrics, etc.
    error: Optional[str] = None
    retry_count: int = 0
    execution_time_ms: float = 0
    metadata: Dict[str, Any] = None
    
    def __post_init__(self):
        if self.metadata is None:
            self.metadata = {}


@dataclass
class RuntimeCapabilities:
    """Describes what a runtime can do"""
    
    runtime_id: str
    category: RuntimeCategory
    supported_os: List[str]  # ["windows", "linux", "macos", "browser"]
    capabilities: List[str]  # ["observe", "click", "type", "navigate"]
    session_mode: str  # "local", "remote", "isolated"
    requires_auth: bool
    health_status: str  # "available", "unavailable", "degraded"
    license: str
    enabled: bool


class ComputerUseAdapter(Protocol):
    """
    Protocol for all runtime adapters.
    Every runtime (Playwright, Windows-MCP, UFO, etc.) must implement this.
    """
    
    async def capabilities(self) -> RuntimeCapabilities:
        """Get runtime capabilities and status"""
        ...
    
    async def initialize(self, config: Dict[str, Any]) -> bool:
        """Initialize the runtime with configuration"""
        ...
    
    async def health_check(self) -> bool:
        """Check if runtime is healthy"""
        ...
    
    async def create_session(self, session_id: str, context: Dict[str, Any] = None) -> bool:
        """Create a new session"""
        ...
    
    async def observe(self, session_id: str, observation_type: ObservationType = None) -> Dict[str, Any]:
        """Observe current state (screenshot, DOM, accessibility tree, etc.)"""
        ...
    
    async def execute(self, request: ActionRequest) -> ActionResult:
        """Execute an action (click, type, navigate, etc.)"""
        ...
    
    async def verify(self, session_id: str, condition: Dict[str, Any]) -> bool:
        """Verify a condition (for assertions and verification)"""
        ...
    
    async def get_history(self, session_id: str, limit: int = 10) -> List[Dict[str, Any]]:
        """Get action history"""
        ...
    
    async def close_session(self, session_id: str) -> bool:
        """Close a session"""
        ...
    
    async def record_start(self, session_id: str) -> bool:
        """Start recording for replay"""
        ...
    
    async def record_stop(self, session_id: str) -> Dict[str, Any]:
        """Stop recording and get replay data"""
        ...
    
    async def replay(self, session_id: str, replay_data: Dict[str, Any]) -> bool:
        """Replay recorded actions"""
        ...


class RuntimeAdapter:
    """
    Base implementation for all adapters.
    Subclasses implement specific runtime (Playwright, UFO, etc.)
    """
    
    def __init__(self, runtime_id: str, category: RuntimeCategory):
        self.runtime_id = runtime_id
        self.category = category
        self.sessions: Dict[str, Dict[str, Any]] = {}
        self.enabled = True
        self.health_status = "unknown"
    
    async def capabilities(self) -> RuntimeCapabilities:
        """Override in subclass"""
        raise NotImplementedError
    
    async def initialize(self, config: Dict[str, Any]) -> bool:
        """Override in subclass"""
        raise NotImplementedError
    
    async def health_check(self) -> bool:
        """Override in subclass"""
        raise NotImplementedError
    
    async def create_session(self, session_id: str, context: Dict[str, Any] = None) -> bool:
        """Default: create session entry"""
        self.sessions[session_id] = {
            "context": context or {},
            "history": [],
            "recording": False,
        }
        return True
    
    async def observe(self, session_id: str, observation_type: ObservationType = None) -> Dict[str, Any]:
        """Override in subclass"""
        raise NotImplementedError
    
    async def execute(self, request: ActionRequest) -> ActionResult:
        """Override in subclass"""
        raise NotImplementedError
    
    async def verify(self, session_id: str, condition: Dict[str, Any]) -> bool:
        """Default: can be overridden"""
        return True
    
    async def get_history(self, session_id: str, limit: int = 10) -> List[Dict[str, Any]]:
        """Default: return session history"""
        if session_id not in self.sessions:
            return []
        return self.sessions[session_id]["history"][-limit:]
    
    async def close_session(self, session_id: str) -> bool:
        """Default: cleanup session"""
        if session_id in self.sessions:
            del self.sessions[session_id]
        return True
    
    async def record_start(self, session_id: str) -> bool:
        """Default: mark session as recording"""
        if session_id in self.sessions:
            self.sessions[session_id]["recording"] = True
            self.sessions[session_id]["replay_data"] = []
        return True
    
    async def record_stop(self, session_id: str) -> Dict[str, Any]:
        """Default: stop recording"""
        if session_id in self.sessions:
            self.sessions[session_id]["recording"] = False
            return {
                "session_id": session_id,
                "replay_data": self.sessions[session_id].get("replay_data", []),
            }
        return {}
    
    async def replay(self, session_id: str, replay_data: Dict[str, Any]) -> bool:
        """Override in subclass"""
        raise NotImplementedError
    
    async def _record_action(self, session_id: str, action: Dict[str, Any]):
        """Helper: record action if recording is enabled"""
        if session_id in self.sessions and self.sessions[session_id]["recording"]:
            self.sessions[session_id]["replay_data"].append(action)
    
    async def _add_to_history(self, session_id: str, action: Dict[str, Any]):
        """Helper: add action to history"""
        if session_id in self.sessions:
            self.sessions[session_id]["history"].append(action)
