"""
================================================================================
  HYPERFLOW AUTOMATION PIPELINE - CONFIGURATION
================================================================================
"""
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent

CONFIG = {
    "WORKSPACE_DIR": str(BASE_DIR),
    "HEADLESS": os.environ.get("HEADLESS", "false").lower() == "true",
    "DEFAULT_TIMEOUT_MS": int(os.environ.get("AUTOMATION_TIMEOUT", "25000")),
    "CHROME_CDP_URL": os.environ.get("CHROME_CDP_URL", None),
    "ENGINE_API_URL": os.environ.get("WORKFLOW_ENGINE_URL", "http://127.0.0.1:8000/action/execute"),
    "SCREENSHOTS_DIR": str(BASE_DIR / "screenshots"),
}
