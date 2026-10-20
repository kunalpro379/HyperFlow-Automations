"""
Custom exceptions for the Unified Computer Agent.
"""


class ComputerAgentException(Exception):
    """Base exception for all agent errors"""

    def __init__(self, message: str, error_code: str = "AGENT_ERROR", details: dict = None):
        self.message = message
        self.error_code = error_code
        self.details = details or {}
        super().__init__(self.message)


class ConfigurationError(ComputerAgentException):
    """Configuration loading or validation error"""

    def __init__(self, message: str, details: dict = None):
        super().__init__(message, "CONFIG_ERROR", details)


class MCPError(ComputerAgentException):
    """MCP server or client error"""

    def __init__(self, message: str, details: dict = None):
        super().__init__(message, "MCP_ERROR", details)


class ToolDiscoveryError(MCPError):
    """Failed to discover tools from MCP server"""

    def __init__(self, server_name: str, details: dict = None):
        message = f"Failed to discover tools from MCP server: {server_name}"
        super().__init__(message, {"server": server_name, **(details or {})})


class ToolExecutionError(ComputerAgentException):
    """Failed to execute a tool"""

    def __init__(self, tool_name: str, message: str, details: dict = None):
        full_message = f"Tool execution failed: {tool_name} - {message}"
        super().__init__(full_message, "TOOL_EXECUTION_ERROR", {"tool": tool_name, **(details or {})})


class ToolNotFoundError(ComputerAgentException):
    """Requested tool not found"""

    def __init__(self, tool_name: str, available_tools: list = None):
        message = f"Tool not found: {tool_name}"
        details = {"available_tools": available_tools or []}
        super().__init__(message, "TOOL_NOT_FOUND", details)


class CapabilityError(ComputerAgentException):
    """Requested capability not available"""

    def __init__(self, capability: str, details: dict = None):
        message = f"Capability not available: {capability}"
        super().__init__(message, "CAPABILITY_ERROR", {"capability": capability, **(details or {})})


class SessionError(ComputerAgentException):
    """Session management error"""

    def __init__(self, message: str, session_id: str = None, details: dict = None):
        super().__init__(
            message,
            "SESSION_ERROR",
            {"session_id": session_id, **(details or {})}
        )


class SessionNotFoundError(SessionError):
    """Session does not exist"""

    def __init__(self, session_id: str):
        super().__init__(f"Session not found: {session_id}", session_id)


class SessionLockError(SessionError):
    """Cannot acquire session lock"""

    def __init__(self, session_id: str, reason: str = None):
        super().__init__(f"Failed to lock session: {session_id}", session_id, {"reason": reason})


class TaskError(ComputerAgentException):
    """Task execution error"""

    def __init__(self, message: str, task_id: str = None, details: dict = None):
        super().__init__(
            message,
            "TASK_ERROR",
            {"task_id": task_id, **(details or {})}
        )


class TaskNotFoundError(TaskError):
    """Task does not exist"""

    def __init__(self, task_id: str):
        super().__init__(f"Task not found: {task_id}", task_id)


class TaskExecutionError(TaskError):
    """Task execution failed"""

    def __init__(self, task_id: str, message: str, retry_count: int = None, details: dict = None):
        full_message = f"Task execution failed: {message}"
        super().__init__(
            full_message,
            task_id,
            {"retry_count": retry_count, **(details or {})}
        )


class TaskTimeoutError(TaskError):
    """Task execution timed out"""

    def __init__(self, task_id: str, timeout_seconds: int):
        super().__init__(
            f"Task timed out after {timeout_seconds} seconds",
            task_id,
            {"timeout_seconds": timeout_seconds}
        )


class ApprovalRequiredError(ComputerAgentException):
    """Action requires approval before execution"""

    def __init__(self, action: str, reason: str = None, details: dict = None):
        message = f"Approval required for action: {action}"
        super().__init__(
            message,
            "APPROVAL_REQUIRED",
            {"action": action, "reason": reason, **(details or {})}
        )


class PermissionDeniedError(ComputerAgentException):
    """User does not have permission for action"""

    def __init__(self, action: str, details: dict = None):
        message = f"Permission denied for action: {action}"
        super().__init__(message, "PERMISSION_DENIED", {"action": action, **(details or {})})


class RecoveryError(ComputerAgentException):
    """Failed to recover from error"""

    def __init__(self, message: str, original_error: Exception = None, details: dict = None):
        full_details = {"original_error": str(original_error), **(details or {})}
        super().__init__(message, "RECOVERY_ERROR", full_details)


class CheckpointError(ComputerAgentException):
    """Checkpoint save/load error"""

    def __init__(self, message: str, checkpoint_id: str = None, details: dict = None):
        super().__init__(
            message,
            "CHECKPOINT_ERROR",
            {"checkpoint_id": checkpoint_id, **(details or {})}
        )


class LLMError(ComputerAgentException):
    """LLM provider error"""

    def __init__(self, message: str, provider: str = None, details: dict = None):
        super().__init__(
            message,
            "LLM_ERROR",
            {"provider": provider, **(details or {})}
        )


class ValidationError(ComputerAgentException):
    """Input validation error"""

    def __init__(self, message: str, field: str = None, details: dict = None):
        super().__init__(
            message,
            "VALIDATION_ERROR",
            {"field": field, **(details or {})}
        )
