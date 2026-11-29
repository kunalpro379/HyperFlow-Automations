"""Thin FastAPI entrypoint for Hyperflow HarnessAgents Webserver."""
from __future__ import annotations

import logging
import os
import sys
from pathlib import Path
from typing import Any, Optional

import uvicorn
from fastapi import FastAPI

WEBSERVER_DIR = Path(__file__).resolve().parent
HARNESS_DIR = WEBSERVER_DIR.parent
WORKSPACE_ROOT = HARNESS_DIR.parent

if str(HARNESS_DIR) not in sys.path:
    sys.path.insert(0, str(HARNESS_DIR))
if str(WORKSPACE_ROOT) not in sys.path:
    sys.path.insert(0, str(WORKSPACE_ROOT))

try:
    import hyperflow_log as hlog
except Exception:
    hlog = None

from Application.HarnessBuilder import build_harness
from Application.MultiAgents.A2A import A2AServer, A2ASkill
from Application.Tools.Toolset import coding_tools
from Application.Utils.RuntimeConfig import load_runtime_config
from Webserver.Controller.harness_controller import HarnessController
from Webserver.Middleware.cors import setup_middleware
from Webserver.Routes.harness_routes import create_harness_router
from Webserver.Services.harness_service import HarnessService

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")

if hlog:
    try:
        _log_file = hlog.log_file("HarnessAgentServer", "harness-agent")
        _fh = logging.FileHandler(_log_file, encoding="utf-8")
        _fh.setFormatter(logging.Formatter("%(asctime)s [%(levelname)s] %(name)s: %(message)s"))
        logging.getLogger().addHandler(_fh)
    except Exception:
        pass
    hlog.register("HarnessAgentServer", tech="Python · FastAPI · A2A", portal="HarnessAgentServer")
    hlog.agent_event("HarnessAgentServer", "STARTING", "webserver boot")

app = FastAPI(title="Hyperflow HarnessAgents Webserver", version="2.0.0")
setup_middleware(app)

service = HarnessService(HARNESS_DIR, WORKSPACE_ROOT)
controller = HarnessController(service)
app.include_router(create_harness_router(controller))


def _a2a_agent_factory(context_id: str):
    harness, _ = build_harness(
        workspace=service.workspace,
        model_name=service.current_model,
        sandbox_kind=service.current_sandbox,
    )
    return harness


def _default_a2a_skills() -> list[A2ASkill]:
    skills: list[A2ASkill] = []
    for schema in coding_tools("full").schemas():
        fn = schema.get("function") or {}
        tool_name = str(fn.get("name") or "")
        if tool_name:
            skills.append(
                A2ASkill(
                    id=tool_name,
                    name=tool_name,
                    description=str(fn.get("description") or ""),
                    tags=["harness"],
                )
            )
    return skills


a2a_server = A2AServer(
    agent_factory=_a2a_agent_factory,
    name="Hyperflow Harness Agent",
    description="Autonomous coding, swarm, graph, and background-worker Harness exposed via A2A.",
    http_url=f"http://127.0.0.1:{int(os.environ.get('HARNESS_PORT', '5050'))}",
    skills=_default_a2a_skills(),
)
app.include_router(a2a_server.create_router())


_ACTIVE_PORT = int(os.environ.get("HARNESS_PORT", "5050"))


@app.on_event("startup")
async def _hlog_startup() -> None:
    if not hlog:
        return
    svc = hlog.register("HarnessAgentServer", tech="Python · FastAPI · A2A",
                        portal="HarnessAgentServer")
    svc.ready(_ACTIVE_PORT, detail="uvicorn up · A2A router mounted")
    skills = len(a2a_server.skills) if getattr(a2a_server, "skills", None) else 0
    hlog.agent_event("HarnessAgentServer", "RUNNING",
                     f"{skills} A2A skills registered")


_SERVER_CFG = load_runtime_config().get("server") or {}


def run_server(
    port: Optional[int] = None,
    host: Optional[str] = None,
    args: Any = None,
):
    cfg_server = load_runtime_config().get("server") or {}
    resolved_port = int(port if port is not None else cfg_server.get("port", 5050))
    resolved_host = str(host if host is not None else cfg_server.get("host", "0.0.0.0"))
    global _ACTIVE_PORT
    _ACTIVE_PORT = resolved_port
    if hlog:
        svc = hlog.register("HarnessAgentServer", tech="Python · FastAPI · A2A",
                            portal="HarnessAgentServer")
        svc.starting(f"port {resolved_port} · sandbox {service.current_sandbox}")
        hlog.banner([
            "=" * 60,
            f"  HYPERFLOW HARNESS AGENT WEBSERVER (Port {resolved_port})",
            f"  Directory: {HARNESS_DIR}",
            f"  Sandbox  : {service.current_sandbox}",
            f"  Tech     : Python · FastAPI · A2A · Agents",
            "=" * 60,
        ])
    else:
        print("=" * 60)
        print(f"  HYPERFLOW HARNESS AGENT WEBSERVER (Port {resolved_port})")
        print(f"  Directory: {HARNESS_DIR}")
        print(f"  Sandbox  : {service.current_sandbox}")
        print("=" * 60, flush=True)
    uvicorn.run(app, host=resolved_host, port=resolved_port, reload=False, log_level="info")


def main():
    cfg_server = load_runtime_config().get("server") or {}
    port = int(os.environ.get("HARNESS_PORT", str(cfg_server.get("port", 5050))))
    host = os.environ.get("HARNESS_HOST", str(cfg_server.get("host", "0.0.0.0")))
    run_server(port=port, host=host)


if __name__ == "__main__":
    main()
