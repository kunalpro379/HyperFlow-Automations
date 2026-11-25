"""Repository layer bridging Application ThreadStore, LocalVectorStore, and ContextInjector."""
from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List, Optional

from Application.ContextMgmt.ContextInjector import ContextInjector
from Application.Sessions.ThreadStore import ThreadStore
from Application.Storage.VectorStore import LocalVectorStore


class HarnessRepository:
    """Persists session threads, conversation history, and semantic vectors."""

    def __init__(self, state_dir: Path):
        self.thread_store = ThreadStore(state_dir)
        self.vector_store = LocalVectorStore(state_dir / "vectors.db")
        self.context_injector = ContextInjector(self.thread_store, self.vector_store)

    @property
    def active_session_id(self) -> str:
        return self.thread_store.active_session_id

    @active_session_id.setter
    def active_session_id(self, value: str) -> None:
        self.thread_store.active_session_id = value

    def list_sessions(self) -> Dict[str, Dict[str, Any]]:
        return self.thread_store.sessions

    def create_or_update_session(
        self, session_id: Optional[str] = None, title: Optional[str] = None, model: Optional[str] = None
    ) -> str:
        return self.thread_store.ensure_session(session_id, title=title, model=model)

    def delete_session(self, session_id: str) -> str:
        return self.thread_store.delete_session(session_id)

    def get_history(self, session_id: str) -> List[Dict[str, Any]]:
        return self.thread_store.get_history(session_id)

    def save_history(self, session_id: str, messages: List[Dict[str, Any]], title: Optional[str] = None) -> None:
        self.thread_store.set_history(session_id, messages, title=title)

    def record_turn(self, session_id: str, role: str, content: str) -> None:
        self.thread_store.append_message(session_id, role, content)
        self.vector_store.add(content, namespace="conversation", session_id=session_id, role=role)

    def build_contextual_prompt(self, message: str, session_id: str) -> str:
        return self.context_injector.build_prompt(
            message, session_id=session_id, max_recent_turns=10, max_vector_hits=3
        )
