"""
Logging configuration for the agent.
Structured logging with JSON output and audit trail.
"""

import json
import logging
import logging.handlers
from pathlib import Path
from typing import Any, Dict

import structlog

from .config import Settings


def setup_logging(settings: Settings) -> None:
    """Configure logging for the application"""
    
    # Create logs directory
    log_dir = Path("./logs")
    log_dir.mkdir(exist_ok=True)
    
    # Configure structlog
    structlog.configure(
        processors=[
            structlog.stdlib.filter_by_level,
            structlog.stdlib.add_logger_name,
            structlog.stdlib.add_log_level,
            structlog.stdlib.PositionalArgumentsFormatter(),
            structlog.processors.TimeStamper(fmt="iso"),
            structlog.processors.StackInfoRenderer(),
            structlog.processors.format_exc_info,
            structlog.processors.UnicodeDecoder(),
            structlog.processors.JSONRenderer(),
        ],
        context_class=dict,
        logger_factory=structlog.stdlib.LoggerFactory(),
        cache_logger_on_first_use=True,
    )
    
    # Configure standard logging
    log_level = getattr(logging, settings.app.log_level, logging.INFO)
    
    # Root logger
    root_logger = logging.getLogger()
    root_logger.setLevel(log_level)
    
    # Console handler with UTF-8 encoding support to prevent charmap UnicodeEncodeError on Windows
    import sys
    try:
        if sys.platform == "win32":
            import io
            # Reconfigure stdout to utf-8 if possible
            if hasattr(sys.stdout, "reconfigure"):
                sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setLevel(log_level)
    console_formatter = logging.Formatter(
        '%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    )
    console_handler.setFormatter(console_formatter)
    root_logger.addHandler(console_handler)
    
    # File handler
    file_handler = logging.handlers.RotatingFileHandler(
        log_dir / "agent.log",
        encoding="utf-8",
        maxBytes=10 * 1024 * 1024,  # 10MB
        backupCount=5,
    )
    file_handler.setLevel(log_level)
    file_formatter = logging.Formatter(
        '%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    )
    file_handler.setFormatter(file_formatter)
    root_logger.addHandler(file_handler)
    
    # Audit log (separate file for security events)
    if settings.observability.audit_logging_enabled:
        audit_log_path = Path(settings.observability.audit_logging_file)
        # If path is relative, put it in logs directory
        if not audit_log_path.is_absolute():
            audit_log_path = log_dir / audit_log_path.name
        
        audit_handler = logging.handlers.RotatingFileHandler(
            audit_log_path,
            maxBytes=50 * 1024 * 1024,  # 50MB
            backupCount=10,
        )
        audit_handler.setFormatter(file_formatter)
        audit_logger = logging.getLogger("audit")
        audit_logger.addHandler(audit_handler)
        audit_logger.setLevel(logging.INFO)


class AuditLogger:
    """Audit logging for security-relevant events"""
    
    def __init__(self):
        self.logger = logging.getLogger("audit")
    
    def log_action(self, action: str, user_id: str, details: Dict[str, Any]) -> None:
        """Log an action"""
        self.logger.info(json.dumps({
            "action": action,
            "user_id": user_id,
            "details": details,
        }))
    
    def log_approval_gate(self, action: str, status: str, details: Dict[str, Any]) -> None:
        """Log approval gate decision"""
        self.logger.warning(json.dumps({
            "event": "approval_gate",
            "action": action,
            "status": status,
            "details": details,
        }))
    
    def log_error(self, error: str, context: Dict[str, Any]) -> None:
        """Log error"""
        self.logger.error(json.dumps({
            "event": "error",
            "error": error,
            "context": context,
        }))
    
    def log_recovery(self, task_id: str, reason: str, details: Dict[str, Any]) -> None:
        """Log recovery attempt"""
        self.logger.info(json.dumps({
            "event": "recovery",
            "task_id": task_id,
            "reason": reason,
            "details": details,
        }))
