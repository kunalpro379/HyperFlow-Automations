"""Bridge clients connecting Extension and Base HarnessAgent."""
from .extension_client import ExtensionBridgeClient
from .harness_client import HarnessAgentClient

__all__ = ["ExtensionBridgeClient", "HarnessAgentClient"]
