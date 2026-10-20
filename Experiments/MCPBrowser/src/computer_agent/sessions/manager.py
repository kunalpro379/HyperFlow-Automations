"""
Session Manager: Handles browser and desktop session lifecycle.
Manages session state, locking, persistence, and recovery.
"""

import asyncio
import json
import logging
import time
import uuid
from typing import Any, Dict, List, Optional

from ..core.config import Settings
from ..core.exceptions import SessionError, SessionLockError, SessionNotFoundError

logger = logging.getLogger(__name__)


class Session:
    """Represents an active browser or desktop session"""

    def __init__(
        self,
        session_id: str,
        user_id: str,
        session_type: str = "browser",  # browser, desktop
        context: Dict[str, Any] = None,
    ):
        self.session_id = session_id
        self.user_id = user_id
        self.session_type = session_type
        self.context = context or {}
        
        # Session lifecycle
        self.created_at = time.time()
        self.last_activity = self.created_at
        self.closed_at: Optional[float] = None
        
        # Session state
        self.is_active = True
        self.is_locked = False
        self.lock_holder: Optional[str] = None
        self.lock_acquired_at: Optional[float] = None
        
        # Browser-specific state
        self.browser_engine: Optional[str] = None  # cua, playwright, selenium
        self.browser_profile_path: Optional[str] = None
        self.active_page_id: Optional[str] = None
        self.tabs: Dict[str, Any] = {}
        
        # Desktop-specific state
        self.desktop_app_context: Dict[str, Any] = {}
        
        # Task tracking
        self.current_task_id: Optional[str] = None
        self.executed_actions: List[Dict[str, Any]] = []
        self.last_checkpoint: Optional[Dict[str, Any]] = None

    def to_dict(self) -> Dict[str, Any]:
        """Serialize session to dictionary"""
        return {
            "session_id": self.session_id,
            "user_id": self.user_id,
            "session_type": self.session_type,
            "created_at": self.created_at,
            "last_activity": self.last_activity,
            "is_active": self.is_active,
            "is_locked": self.is_locked,
            "browser_engine": self.browser_engine,
            "browser_profile_path": self.browser_profile_path,
            "active_page_id": self.active_page_id,
            "current_task_id": self.current_task_id,
        }


class SessionManager:
    """Manages all active sessions"""

    def __init__(self, settings: Settings):
        self.settings = settings
        self.sessions: Dict[str, Session] = {}
        self.session_locks: Dict[str, asyncio.Lock] = {}
        
        # Session cleanup task
        self.cleanup_task: Optional[asyncio.Task] = None
        self.session_ttl = settings.agent.session_ttl_seconds

    async def create_session(
        self,
        user_id: str,
        session_type: str = "browser",
        context: Dict[str, Any] = None,
    ) -> Session:
        """Create a new session"""
        session_id = str(uuid.uuid4())
        session = Session(session_id, user_id, session_type, context)
        
        self.sessions[session_id] = session
        self.session_locks[session_id] = asyncio.Lock()
        
        logger.info(f"Created session: {session_id} for user {user_id}")
        return session

    async def get_session(self, session_id: str) -> Session:
        """Get an existing session"""
        if session_id not in self.sessions:
            raise SessionNotFoundError(session_id)
        
        session = self.sessions[session_id]
        session.last_activity = time.time()
        return session

    async def close_session(self, session_id: str) -> None:
        """Close an active session"""
        try:
            session = await self.get_session(session_id)
            session.is_active = False
            session.closed_at = time.time()
            logger.info(f"Closed session: {session_id}")
        except SessionNotFoundError:
            pass

    async def delete_session(self, session_id: str) -> None:
        """Delete a session (cleanup)"""
        try:
            await self.close_session(session_id)
        finally:
            self.sessions.pop(session_id, None)
            self.session_locks.pop(session_id, None)
            logger.info(f"Deleted session: {session_id}")

    async def acquire_lock(self, session_id: str, lock_holder: str, timeout: float = 5.0) -> bool:
        """
        Acquire exclusive lock on a session.
        Prevents concurrent operations on same session.
        """
        if session_id not in self.session_locks:
            raise SessionNotFoundError(session_id)

        try:
            lock = self.session_locks[session_id]
            acquired = await asyncio.wait_for(lock.acquire(), timeout=timeout)

            if acquired:
                session = await self.get_session(session_id)
                session.is_locked = True
                session.lock_holder = lock_holder
                session.lock_acquired_at = time.time()
                logger.debug(f"Lock acquired for session {session_id} by {lock_holder}")
                return True

            return False

        except asyncio.TimeoutError:
            raise SessionLockError(session_id, "Lock acquisition timeout")

    async def release_lock(self, session_id: str) -> None:
        """Release lock on a session"""
        try:
            session = await self.get_session(session_id)
            session.is_locked = False
            session.lock_holder = None
            session.lock_acquired_at = None

            if session_id in self.session_locks:
                self.session_locks[session_id].release()

            logger.debug(f"Lock released for session {session_id}")

        except SessionNotFoundError:
            pass

    async def set_browser_context(
        self,
        session_id: str,
        browser_engine: str,
        profile_path: str,
    ) -> None:
        """Set browser-specific context for a session"""
        session = await self.get_session(session_id)
        session.browser_engine = browser_engine
        session.browser_profile_path = profile_path
        logger.info(f"Browser context set for session {session_id}: engine={browser_engine}")

    async def record_action(self, session_id: str, action: Dict[str, Any]) -> None:
        """Record an executed action"""
        session = await self.get_session(session_id)
        session.executed_actions.append({
            "timestamp": time.time(),
            **action,
        })

    async def save_checkpoint(self, session_id: str, checkpoint: Dict[str, Any]) -> None:
        """Save a session checkpoint"""
        session = await self.get_session(session_id)
        session.last_checkpoint = {
            "timestamp": time.time(),
            **checkpoint,
        }
        logger.debug(f"Checkpoint saved for session {session_id}")

    async def get_checkpoint(self, session_id: str) -> Optional[Dict[str, Any]]:
        """Get the last checkpoint"""
        session = await self.get_session(session_id)
        return session.last_checkpoint

    async def list_sessions(self, user_id: Optional[str] = None, active_only: bool = False) -> List[Session]:
        """List sessions, optionally filtered"""
        sessions = list(self.sessions.values())

        if user_id:
            sessions = [s for s in sessions if s.user_id == user_id]

        if active_only:
            sessions = [s for s in sessions if s.is_active]

        return sessions

    async def get_user_sessions(self, user_id: str, active_only: bool = True) -> List[Session]:
        """Get sessions for a user"""
        return await self.list_sessions(user_id=user_id, active_only=active_only)

    async def cleanup_expired_sessions(self) -> int:
        """Remove expired sessions"""
        current_time = time.time()
        expired = []

        for session_id, session in list(self.sessions.items()):
            if not session.is_active:
                age = current_time - session.closed_at
                if age > self.session_ttl:
                    expired.append(session_id)

        for session_id in expired:
            await self.delete_session(session_id)
            logger.info(f"Cleaned up expired session: {session_id}")

        return len(expired)

    async def start_cleanup_loop(self) -> None:
        """Start periodic cleanup of expired sessions"""
        if self.cleanup_task:
            return

        async def cleanup_loop():
            while True:
                try:
                    await asyncio.sleep(60)  # Check every minute
                    await self.cleanup_expired_sessions()
                except Exception as e:
                    logger.error(f"Error in cleanup loop: {e}")

        self.cleanup_task = asyncio.create_task(cleanup_loop())
        logger.info("Session cleanup loop started")

    async def stop_cleanup_loop(self) -> None:
        """Stop the cleanup loop"""
        if self.cleanup_task:
            self.cleanup_task.cancel()
            try:
                await self.cleanup_task
            except asyncio.CancelledError:
                pass
            self.cleanup_task = None
            logger.info("Session cleanup loop stopped")

    async def get_session_stats(self) -> Dict[str, Any]:
        """Get statistics about active sessions"""
        sessions = list(self.sessions.values())
        active_sessions = [s for s in sessions if s.is_active]

        return {
            "total_sessions": len(sessions),
            "active_sessions": len(active_sessions),
            "browser_sessions": len([s for s in sessions if s.session_type == "browser"]),
            "desktop_sessions": len([s for s in sessions if s.session_type == "desktop"]),
            "locked_sessions": len([s for s in sessions if s.is_locked]),
        }
