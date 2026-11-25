"""Thin FastAPI entrypoint for Hyperflow HarnessAgents Webserver."""
from __future__ import annotations

import logging
import os
import sys
from pathlib import Path
from typing import Any

import uvicorn
from fastapi import FastAPI

WEBSERVER_DIR = Path(__file__).resolve().parent
HARNESS_DIR = WEBSERVER_DIR.parent
WORKSPACE_ROOT = HARNESS_DIR.parent

if str(HARNESS_DIR) not in sys.path:
    sys.path.insert(0, str(HARNESS_DIR))

from Webserver.Controller.harness_controller import HarnessController
from Webserver.Middleware.cors import setup_middleware
from Webserver.Routes.harness_routes import create_harness_router
from Webserver.Services.harness_service import HarnessService

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")

app = FastAPI(title="Hyperflow HarnessAgents Webserver", version="2.0.0")
setup_middleware(app)

service = HarnessService(HARNESS_DIR, WORKSPACE_ROOT)
controller = HarnessController(service)
app.include_router(create_harness_router(controller))


def run_server(port: int = 5050, host: str = "0.0.0.0", args: Any = None):
    print("=" * 60)
    print(f"  HYPERFLOW HARNESS AGENT WEBSERVER (Port {port})")
    print(f"  Directory: {HARNESS_DIR}")
    print(f"  Sandbox  : {service.current_sandbox}")
    print("=" * 60, flush=True)
    uvicorn.run(app, host=host, port=port, reload=False, log_level="info")


def main():
    port = int(os.environ.get("HARNESS_PORT", "5050"))
    run_server(port=port)


if __name__ == "__main__":
    main()
