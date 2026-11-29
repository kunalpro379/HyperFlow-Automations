"""
In-Place Browser Auto-Recovery Facade
Delegates failure recovery to `engine.BrowserAutomation.healing.RecoveryPipeline`
(Site Profile -> Deterministic Fallbacks -> Weighted Similarity -> Base HarnessAgent).
"""
import sys
from pathlib import Path
from typing import Any, Dict

_REPO_ROOT = str(Path(__file__).resolve().parents[6])
if _REPO_ROOT not in sys.path:
    sys.path.insert(0, _REPO_ROOT)

from engine.BrowserAutomation import optimization_service  # noqa: E402


class InPlaceRecoveryEngine:
    """Thin facade routing Playwright failures through the centralized RecoveryPipeline."""

    async def execute_recovery(self, page, node_data: Dict[str, Any], failed_error: str) -> Dict[str, Any]:
        return await optimization_service.recovery.recover(page, node_data, failed_error)

    recover_action = execute_recovery


_recovery_engine = InPlaceRecoveryEngine()


async def execute_in_place_recovery(page, node_data: Dict[str, Any], failed_error: str) -> Dict[str, Any]:
    return await _recovery_engine.execute_recovery(page, node_data, failed_error)
