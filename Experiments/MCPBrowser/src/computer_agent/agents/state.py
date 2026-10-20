"""
LangGraph Agent State: Defines the task execution state machine.
Maintains all state needed to plan, execute, verify, and recover from tasks.
"""

from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional
from enum import Enum
import time


class TaskStatus(str, Enum):
    """Task execution status"""
    PENDING = "pending"
    PLANNING = "planning"
    EXECUTING = "executing"
    WAITING_FOR_INPUT = "waiting_for_input"
    VERIFYING = "verifying"
    RECOVERING = "recovering"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


class AgentState:
    """
    Represents the complete state of an agent task execution.
    This is what LangGraph checkpoints and resumes.
    """

    def __init__(
        self,
        task_id: str,
        user_id: str,
        session_id: str,
        task_description: str,
    ):
        # Task identification
        self.task_id = task_id
        self.user_id = user_id
        self.session_id = session_id
        self.task_description = task_description

        # Task execution state
        self.status = TaskStatus.PENDING
        self.created_at = time.time()
        self.started_at: Optional[float] = None
        self.completed_at: Optional[float] = None

        # Planning
        self.plan: Optional[str] = None  # LLM-generated plan
        self.required_capabilities: List[str] = []
        self.available_tools: Dict[str, Any] = {}

        # Execution tracking
        self.current_step: int = 0
        self.max_steps: int = 50
        self.actions: List[Dict[str, Any]] = []  # Executed actions with results
        self.observations: List[Dict[str, Any]] = []  # Observations from environment

        # Retry tracking
        self.retry_count: int = 0
        self.max_retries: int = 3
        self.last_error: Optional[str] = None
        self.error_history: List[Dict[str, Any]] = []

        # Verification
        self.verification_result: Optional[Dict[str, Any]] = None
        self.needs_verification: bool = True

        # Recovery and checkpointing
        self.last_checkpoint: Optional[Dict[str, Any]] = None
        self.recovery_attempts: int = 0
        self.can_recover: bool = True

        # Results
        self.result: Optional[Any] = None
        self.success: bool = False
        self.final_message: str = ""
        self.context: Dict[str, Any] = {}
        self.required_runtime_category: Optional[str] = None

        # Mistakes & Learning from Errors
        self.lessons_learned: List[str] = []
        self.failed_actions: List[Dict[str, Any]] = []

        # Human-in-the-loop interaction
        self.agent_question: Optional[str] = None
        self.human_response: Optional[str] = None

    def to_dict(self) -> Dict[str, Any]:
        """Serialize state to dictionary for checkpointing"""
        return {
            "task_id": self.task_id,
            "user_id": self.user_id,
            "session_id": self.session_id,
            "task_description": self.task_description,
            "status": self.status.value,
            "created_at": self.created_at,
            "started_at": self.started_at,
            "completed_at": self.completed_at,
            "plan": self.plan,
            "required_capabilities": self.required_capabilities,
            "current_step": self.current_step,
            "actions": self.actions,
            "observations": self.observations,
            "retry_count": self.retry_count,
            "result": self.result,
            "success": self.success,
            "lessons_learned": self.lessons_learned,
            "failed_actions": self.failed_actions,
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "AgentState":
        """Restore state from dictionary (from checkpoint)"""
        state = cls(
            task_id=data["task_id"],
            user_id=data["user_id"],
            session_id=data["session_id"],
            task_description=data["task_description"],
        )
        state.status = TaskStatus(data.get("status", "pending"))
        state.created_at = data.get("created_at", time.time())
        state.started_at = data.get("started_at")
        state.completed_at = data.get("completed_at")
        state.plan = data.get("plan")
        state.required_capabilities = data.get("required_capabilities", [])
        state.current_step = data.get("current_step", 0)
        state.actions = data.get("actions", [])
        state.observations = data.get("observations", [])
        state.retry_count = data.get("retry_count", 0)
        state.result = data.get("result")
        state.success = data.get("success", False)
        state.lessons_learned = data.get("lessons_learned", [])
        state.failed_actions = data.get("failed_actions", [])
        return state

    def record_mistake(self, action: str, target: str, error: str, lesson: Optional[str] = None) -> str:
        """Record an execution mistake, synthesize a lesson learned, and avoid repeating it"""
        clean_err = str(error).strip()
        if not lesson:
            if "viewport" in clean_err.lower():
                lesson = f"Clicking '{target}' failed because it was outside viewport. RULE: Do not re-click directly. Scroll down first or use search/direct URL."
            elif "disabled" in clean_err.lower():
                lesson = f"Typing into '{target}' failed because field was disabled. RULE: Do not type into disabled fields. Connect or click Start first."
            elif "403" in clean_err or "access denied" in clean_err.lower():
                lesson = f"Direct access to '{target}' was blocked (403/Forbidden). RULE: Search via Google instead of navigating directly."
            else:
                lesson = f"Action '{action}' on target '{target}' failed: {clean_err[:100]}. RULE: Do not repeat this identical action. Try an alternative approach."
        
        self.failed_actions.append({
            "step": self.current_step,
            "action": action,
            "target": target,
            "error": clean_err,
            "lesson": lesson,
            "timestamp": time.time(),
        })
        
        if lesson not in self.lessons_learned:
            self.lessons_learned.append(lesson)
            
        self.add_error(f"Mistake in {action} on {target}: {clean_err}", {"lesson": lesson})
        return lesson

    def get_lessons_prompt(self) -> str:
        """Format active lessons and forbidden actions for LLM prompt injection"""
        if not self.lessons_learned and not self.failed_actions:
            return "No previous mistakes in this session."
        
        lines = [
            "CRITICAL LESSONS LEARNED & STRICT RULES (DO NOT REPEAT THESE MISTAKES):"
        ]
        for idx, l in enumerate(self.lessons_learned[-6:], 1):
            lines.append(f"{idx}. {l}")
            
        recent_fails = self.failed_actions[-4:]
        if recent_fails:
            lines.append("\nFORBIDDEN ACTIONS (THESE RECENT ACTIONS FAILED - DO NOT REPEAT THEM):")
            for f in recent_fails:
                lines.append(f"- FORBIDDEN: action='{f.get('action')}', target='{f.get('target')}' (Reason: {f.get('error', '')[:80]})")
                
        return "\n".join(lines)

    def add_action(self, action: Dict[str, Any]) -> None:
        """Record an action"""
        self.actions.append({
            "step": self.current_step,
            "timestamp": time.time(),
            **action,
        })

    def add_observation(self, observation: Dict[str, Any]) -> None:
        """Record an observation"""
        self.observations.append({
            "timestamp": time.time(),
            **observation,
        })

    def add_error(self, error: str, context: Dict[str, Any] = None) -> None:
        """Record an error"""
        self.last_error = error
        self.error_history.append({
            "timestamp": time.time(),
            "error": error,
            "context": context or {},
            "step": self.current_step,
        })

    def should_retry(self) -> bool:
        """Check if we should retry after an error"""
        return self.retry_count < self.max_retries and self.status in [
            TaskStatus.FAILED,
            TaskStatus.RECOVERING,
        ]

    def can_continue(self) -> bool:
        """Check if task can continue"""
        if self.current_step >= self.max_steps:
            return False
        if self.status == TaskStatus.COMPLETED or self.status == TaskStatus.CANCELLED:
            return False
        return True

    def increment_step(self) -> None:
        """Move to next step"""
        self.current_step += 1

    def mark_completed(self, result: Any = None) -> None:
        """Mark task as completed"""
        self.status = TaskStatus.COMPLETED
        self.success = True
        self.completed_at = time.time()
        self.result = result
        self.final_message = "Task completed successfully"

    def mark_failed(self, message: str = None) -> None:
        """Mark task as failed"""
        self.status = TaskStatus.FAILED
        self.success = False
        self.completed_at = time.time()
        self.final_message = message or "Task failed"

    def get_execution_summary(self) -> str:
        """Get a summary of execution"""
        duration = (self.completed_at or time.time()) - self.created_at
        return f"""
Task: {self.task_id}
Status: {self.status.value}
Steps: {self.current_step}/{self.max_steps}
Retries: {self.retry_count}/{self.max_retries}
Duration: {duration:.1f}s
Actions: {len(self.actions)}
Errors: {len(self.error_history)}
Success: {self.success}
"""


# Type hints for LangGraph
class StateSnapshot:
    """Snapshot of agent state at a point in time"""
    
    def __init__(self, agent_state: AgentState):
        self.data = agent_state.to_dict()
        self.created_at = time.time()
