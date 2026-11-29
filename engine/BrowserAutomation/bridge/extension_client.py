"""Bridge client to communicate with the live Chrome Extension via Node Bridge (:3000)."""
import os
import json
import urllib.request
import urllib.error
from typing import Any, Dict, Optional


class ExtensionBridgeClient:
    """Sends synchronous/async commands to the live Chrome Extension through Node Bridge."""

    def __init__(self, base_url: Optional[str] = None):
        self.base_url = (base_url or os.environ.get("NODE_BRIDGE_URL") or "http://127.0.0.1:3000").rstrip("/")

    def send_command(
        self,
        command: str,
        params: Optional[Dict[str, Any]] = None,
        tab_id: Optional[int] = None,
        timeout_sec: float = 12.0,
    ) -> Dict[str, Any]:
        payload = {
            "command": command,
            "params": params or {},
            "tabId": tab_id,
            "timeoutMs": int(timeout_sec * 1000),
        }
        req = urllib.request.Request(
            f"{self.base_url}/api/browser/command",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout_sec + 2.0) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as err:
            try:
                return json.loads(err.read().decode("utf-8"))
            except Exception:
                return {"success": False, "error": f"Extension bridge HTTP {err.code}"}
        except Exception as exc:
            return {"success": False, "error": f"Extension bridge unreachable: {exc}"}

    def get_filtered_snapshot(
        self,
        query: str = "",
        action_filter: str = "",
        max_elements: int = 25,
        tab_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        return self.send_command(
            "GET_FILTERED_SNAPSHOT",
            params={"options": {"query": query, "actionFilter": action_filter, "maxElements": max_elements}},
            tab_id=tab_id,
        )

    def expand_context(self, eids: list, include: Optional[list] = None, tab_id: Optional[int] = None,
                       frame_id: Optional[int] = None) -> Dict[str, Any]:
        return self.send_command(
            "EXPAND_CONTEXT",
            params={"eids": eids, "include": include or ["parent", "siblings", "table", "candidates"],
                    "frameId": frame_id},
            tab_id=tab_id,
        )

    def validate_candidates(self, candidates: list, tab_id: Optional[int] = None,
                            frame_id: Optional[int] = None) -> Dict[str, Any]:
        return self.send_command(
            "VALIDATE_CANDIDATES",
            params={"candidates": candidates, "frameId": frame_id},
            tab_id=tab_id,
        )

    def inspect_selector_tree(self, selector: str = "", eid: Optional[str] = None,
                              tab_id: Optional[int] = None, frame_id: Optional[int] = None) -> Dict[str, Any]:
        return self.send_command(
            "INSPECT_SELECTOR_TREE",
            params={"selector": selector, "eid": eid, "frameId": frame_id},
            tab_id=tab_id,
        )

    def execute_action(self, command: Dict[str, Any], use_trusted_cdp: bool = False, tab_id: Optional[int] = None) -> Dict[str, Any]:
        return self.send_command(
            "EXECUTE_ACTION",
            params={"command": command, "useTrustedCdp": use_trusted_cdp},
            tab_id=tab_id,
        )
