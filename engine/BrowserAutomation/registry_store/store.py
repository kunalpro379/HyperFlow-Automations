"""Versioned Automation Registry, Repair Audit Log & Site Profile Persistence."""
import json
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, Optional
from urllib.parse import urlparse

from ..compiler.dsl_schema import SiteProfile


class AutomationStore:
    """Stores versioned workflows, learned site profiles, and repair audit logs."""

    def __init__(self, base_dir: Optional[Path] = None):
        if base_dir is None:
            base_dir = Path(__file__).resolve().parents[2] / "Core" / "data" / "browser_automations"
        self.base_dir = Path(base_dir)
        self.profiles_dir = self.base_dir / "site_profiles"
        self.workflows_dir = self.base_dir / "workflows"
        self.repairs_log = self.base_dir / "repairs.jsonl"
        self.profiles_dir.mkdir(parents=True, exist_ok=True)
        self.workflows_dir.mkdir(parents=True, exist_ok=True)

    @staticmethod
    def _domain_key(url_or_domain: str) -> str:
        if "://" in (url_or_domain or ""):
            host = urlparse(url_or_domain).netloc
        else:
            host = url_or_domain or "default"
        return host.replace(":", "_").replace("/", "_") or "default"

    def load_site_profile(self, url_or_domain: str) -> SiteProfile:
        key = self._domain_key(url_or_domain)
        path = self.profiles_dir / f"{key}.json"
        if path.exists():
            try:
                data = json.loads(path.read_text(encoding="utf-8"))
                return SiteProfile(
                    site_id=data.get("site_id", key),
                    domain=data.get("domain", key),
                    preferred_strategies=data.get("preferred_strategies", ["test_id", "role", "label", "id", "aria"]),
                    wait_strategies=data.get("wait_strategies", ["element_visible", "network_idle"]),
                    learned_locators=data.get("learned_locators", {}),
                    updated_at=data.get("updated_at", ""),
                )
            except Exception:
                pass
        return SiteProfile(site_id=key, domain=key)

    def save_site_profile(self, profile: SiteProfile) -> None:
        profile.updated_at = datetime.utcnow().isoformat() + "Z"
        path = self.profiles_dir / f"{self._domain_key(profile.domain)}.json"
        path.write_text(json.dumps(profile.to_dict(), indent=2), encoding="utf-8")

    def record_learned_locator(
        self,
        url: str,
        old_selector: str,
        new_selector: str,
        strategy: str,
        method: str,
        confidence: float,
    ) -> None:
        profile = self.load_site_profile(url)
        profile.learned_locators[old_selector] = {
            "selector": new_selector,
            "strategy": strategy,
            "method": method,
            "confidence": confidence,
            "updated_at": datetime.utcnow().isoformat() + "Z",
        }
        self.save_site_profile(profile)

        entry = {
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "domain": profile.domain,
            "url": url,
            "old_selector": old_selector,
            "new_selector": new_selector,
            "strategy": strategy,
            "method": method,
            "confidence": confidence,
        }
        with self.repairs_log.open("a", encoding="utf-8") as fh:
            fh.write(json.dumps(entry) + "\n")

    def lookup_learned_locator(self, url: str, old_selector: str) -> Optional[str]:
        profile = self.load_site_profile(url)
        rec = profile.learned_locators.get(old_selector)
        return rec.get("selector") if isinstance(rec, dict) else None

    def save_workflow(self, workflow_dict: Dict[str, Any]) -> Dict[str, Any]:
        wf_id = workflow_dict.get("id") or f"wf_{int(datetime.utcnow().timestamp())}"
        wf_dir = self.workflows_dir / wf_id
        versions_dir = wf_dir / "versions"
        versions_dir.mkdir(parents=True, exist_ok=True)

        version = workflow_dict.get("version", "1.0.0")
        (versions_dir / f"{version}.json").write_text(json.dumps(workflow_dict, indent=2), encoding="utf-8")
        (wf_dir / "manifest.json").write_text(json.dumps(workflow_dict, indent=2), encoding="utf-8")
        return {"id": wf_id, "version": version, "path": str(wf_dir / "manifest.json")}
