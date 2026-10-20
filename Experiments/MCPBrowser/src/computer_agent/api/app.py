"""
FastAPI application factory and middleware setup.
"""

import logging
from typing import TYPE_CHECKING
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

if TYPE_CHECKING:
    from ..main import Agent

logger = logging.getLogger(__name__)


def create_app(agent: "Agent") -> FastAPI:
    """Create and configure FastAPI application"""
    
    app = FastAPI(
        title=agent.settings.api.title,
        description=agent.settings.api.description,
        version=agent.settings.api.version,
    )
    
    # Add CORS middleware
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    
    # Add request/response logging middleware
    from .middleware import LoggingMiddleware
    app.add_middleware(LoggingMiddleware)
    
    # Include routers
    from .routes import task, tools, sessions, health
    
    app.include_router(health.router, prefix="/health", tags=["health"])
    app.include_router(tools.router, prefix="/api/tools", tags=["tools"])
    app.include_router(task.router, prefix="/api/tasks", tags=["tasks"])
    app.include_router(task.router, prefix="/tasks", tags=["tasks"])
    app.include_router(sessions.router, prefix="/api/sessions", tags=["sessions"])
    
    # Serve static files (HTML dashboard)
    static_dir = Path(__file__).parent / "static"
    if static_dir.exists():
        app.mount("/", StaticFiles(directory=str(static_dir), html=True), name="static")
    else:
        logger.warning(f"Static directory not found: {static_dir}")
    
    # Store agent reference
    app.state.agent = agent
    
    # Startup/shutdown events
    @app.on_event("startup")
    async def startup():
        logger.info("FastAPI application started")
    
    @app.on_event("shutdown")
    async def shutdown():
        logger.info("FastAPI application shutting down")
        await agent.shutdown()
    
    return app
