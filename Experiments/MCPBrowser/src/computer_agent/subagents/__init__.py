"""
Autonomous Subagents: Specialized agents for parallel task execution.
Each subagent focuses on specific domain and runs autonomously.
"""

from .base import (
    SubAgent,
    MultiAgentPool,
    AgentType,
    SubtaskDefinition,
    SubtaskResult,
)
from .browser_agent import BrowserSubAgent
from .desktop_agent import DesktopSubAgent
from .verification_agent import VerificationSubAgent
from .recovery_agent import RecoverySubAgent
from .decomposer import TaskDecomposer, ParallelExecutor

__all__ = [
    # Base
    "SubAgent",
    "MultiAgentPool",
    "AgentType",
    "SubtaskDefinition",
    "SubtaskResult",
    # Implementations
    "BrowserSubAgent",
    "DesktopSubAgent",
    "VerificationSubAgent",
    "RecoverySubAgent",
    # Coordination
    "TaskDecomposer",
    "ParallelExecutor",
]
