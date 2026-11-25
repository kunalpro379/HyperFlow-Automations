"""
Base Browser Provider Interface
"""
from abc import ABC, abstractmethod
from typing import Dict, Any


class IBrowserProvider(ABC):
    """Abstract interface that all browser automation providers must implement."""

    provider_name: str = "base"

    @abstractmethod
    def execute(self, node_data: Dict[str, Any]) -> Dict[str, Any]:
        """Executes a browser action node."""
        pass

    @abstractmethod
    def close_session(self, session_id: str) -> bool:
        """Closes a browser session."""
        pass
