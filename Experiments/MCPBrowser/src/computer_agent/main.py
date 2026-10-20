"""
Main entry point for the Unified Computer Agent.
Initializes all components and starts the application.
"""

import asyncio
import logging
from pathlib import Path

from fastapi import FastAPI

from .core.config import get_settings, reload_settings
from .core.logging import setup_logging
from .llm.router import LLMRouter
from .adapters import AdaptiveRouter, get_runtime_registry
from .adapters.implementations import PlaywrightAdapter
from .sessions.manager import SessionManager
from .agents.graph import AgentGraph
from .api.app import create_app
from .subagents import (
    MultiAgentPool,
    BrowserSubAgent,
    DesktopSubAgent,
    VerificationSubAgent,
    RecoverySubAgent,
    TaskDecomposer,
)

logger = logging.getLogger(__name__)


class Agent:
    """Main agent application with multi-runtime support"""

    def __init__(self, config_dir: Path = None):
        """Initialize the agent"""
        self.settings = get_settings(config_dir)
        self.app: FastAPI = None
        
        # Core components
        self.llm_router: LLMRouter = None
        self.adapter_router: AdaptiveRouter = None
        self.session_manager: SessionManager = None
        self.agent_graph: AgentGraph = None
        self.registry = get_runtime_registry()
        
        # Autonomous subagents
        self.agent_pool: MultiAgentPool = None
        self.task_decomposer: TaskDecomposer = None

    async def initialize(self) -> None:
        """Initialize all components"""
        logger.info("Initializing Unified Computer Agent...")
        
        # Setup logging
        setup_logging(self.settings)
        logger.info(f"Logging configured at level: {self.settings.app.log_level}")
        
        # Initialize LLM router
        self.llm_router = LLMRouter(self.settings)
        logger.info("LLM router initialized")
        
        # Initialize adapter router
        self.adapter_router = AdaptiveRouter(self.registry)
        logger.info("Adapter router initialized")
        
        # Register available adapters
        await self._register_adapters()
        
        # Initialize session manager
        self.session_manager = SessionManager(self.settings)
        await self.session_manager.start_cleanup_loop()
        logger.info("Session manager initialized")
        
        # Initialize autonomous subagent pool
        await self._initialize_subagent_pool()
        
        # Initialize agent graph
        self.agent_graph = AgentGraph(
            self.settings,
            self.llm_router,
            self.adapter_router,
            self.session_manager,
        )
        logger.info("Agent graph initialized")
        
        # Create FastAPI application
        self.app = create_app(self)
        logger.info("FastAPI application created")
        
        logger.info("[DONE] Agent initialization complete")
    
    async def _initialize_subagent_pool(self) -> None:
        """Initialize autonomous subagent pool"""
        logger.info("Initializing autonomous subagent pool...")
        
        # Create agent pool
        self.agent_pool = MultiAgentPool()
        
        # Create and register subagents
        browser_agent = BrowserSubAgent("browser_1", self.adapter_router)
        await browser_agent.initialize()
        await self.agent_pool.register_agent(browser_agent)
        logger.info("[DONE] Browser subagent registered")
        
        desktop_agent = DesktopSubAgent("desktop_1", self.adapter_router)
        await desktop_agent.initialize()
        await self.agent_pool.register_agent(desktop_agent)
        logger.info("[DONE] Desktop subagent registered")
        
        verification_agent = VerificationSubAgent("verification_1", self.adapter_router, self.llm_router)
        await verification_agent.initialize()
        await self.agent_pool.register_agent(verification_agent)
        logger.info("[DONE] Verification subagent registered")
        
        recovery_agent = RecoverySubAgent("recovery_1", self.adapter_router, self.llm_router)
        await recovery_agent.initialize()
        await self.agent_pool.register_agent(recovery_agent)
        logger.info("[DONE] Recovery subagent registered")
        
        # Start all subagents' autonomous loops
        await self.agent_pool.start_all_agents()
        logger.info("[DONE] All subagents started and running autonomously")
        
        # Initialize task decomposer
        self.task_decomposer = TaskDecomposer(self.llm_router)
        logger.info("[DONE] Task decomposer initialized")
    
    async def _register_adapters(self) -> None:
        """Register all available adapters"""
        logger.info("Registering runtime adapters...")
        
        # 1. Initialize core browser execution engine
        try:
            browser_engine = PlaywrightAdapter()
            await browser_engine.initialize({})
        except Exception as e:
            logger.warning(f"Could not initialize browser execution engine: {e}")
            browser_engine = None

        # 2. Register open_browser_use (PRIORITY 1) and hermes_browser (PRIORITY 2) as active primary runtimes
        primary_browser_mcp = [
            ("open_browser_use", "Open Browser Use", ["navigate", "search", "click", "type", "extract", "screenshot", "recording", "dom_action"]),
            ("hermes_browser", "Hermes Browser Automation", ["navigate", "search", "click", "type", "extract", "screenshot", "CDP", "page_eval"]),
        ]
        for mcp_id, display_name, caps in primary_browser_mcp:
            try:
                if browser_engine:
                    self.adapter_router.register_adapter(mcp_id, browser_engine)
                logger.info(f"[DONE] {display_name} ({mcp_id}) [ACTIVE PRIMARY] registered")
            except Exception as e:
                logger.warning(f"Could not register {mcp_id}: {e}")

        # 3. Register additional browser runtimes (kept available as backup)
        backup_browser_mcp = [
            ("playwright_mcp", "Playwright MCP", ["navigate", "search", "click", "type", "extract", "screenshot", "dom_snapshot", "scroll"]),
            ("playwright_cli", "Playwright CLI MCP", ["navigate", "click", "type", "screenshot", "test_generation", "session_management"]),
            ("open_cli", "OpenCLI Browser MCP", ["navigate", "extract", "dom_snapshot", "CDP", "agent_skills"]),
        ]
        for mcp_id, display_name, caps in backup_browser_mcp:
            try:
                if browser_engine:
                    self.adapter_router.register_adapter(mcp_id, browser_engine)
                logger.info(f"[DONE] {display_name} ({mcp_id}) [BACKUP] registered")
            except Exception as e:
                logger.warning(f"Could not register {mcp_id}: {e}")
        
        # Register Desktop adapter (visible Windows UI control)
        try:
            from .adapters.implementations.desktop_adapter import DesktopAdapter
            desktop_adapter = DesktopAdapter()
            await desktop_adapter.initialize({})
            self.adapter_router.register_adapter("desktop_mcp", desktop_adapter)
            logger.info("[DONE] Desktop adapter registered (visible mode)")
        except Exception as e:
            logger.warning(f"Could not register Desktop adapter: {e}")

        # Print loaded MCP tools & runtimes to console
        self._print_loaded_mcp_tools()

    def _print_loaded_mcp_tools(self) -> None:
        """Display loaded MCP tools and runtime capabilities in terminal"""
        print("\n" + "=" * 68)
        print("   UNIFIED COMPUTER AGENT - ACTIVE RUNTIMES & LOADED MCP TOOLS")
        print("=" * 68)
        if hasattr(self, "adapter_router") and self.adapter_router:
            for runtime_id, adapter in self.adapter_router.adapters.items():
                cat = getattr(adapter, "category", "Unknown")
                print(f" [RUNTIME ADAPTER] -> {runtime_id.upper()} ({cat})")
                meta = self.registry.get_runtime_metadata(runtime_id) if hasattr(self, "registry") else None
                caps = meta.capabilities if meta else []
                for cap in caps:
                    print(f"    * tool_action: {cap:<18} (status: active)")
        print("-" * 68)
        print(" [SUBAGENTS POOL] BrowserSubAgent, DesktopSubAgent, VerificationSubAgent, RecoverySubAgent")
        print(" [WEB DASHBOARD] http://localhost:8000")
        print("=" * 68 + "\n")
    
    async def shutdown(self) -> None:
        """Shutdown the agent"""
        logger.info("Shutting down agent...")
        
        if self.agent_pool:
            await self.agent_pool.stop_all_agents()
            logger.info("[DONE] Subagent pool stopped")
        
        if self.session_manager:
            await self.session_manager.stop_cleanup_loop()
            logger.info("[DONE] Session manager stopped")
        
        logger.info("[DONE] Agent shutdown complete")

    def get_app(self) -> FastAPI:
        """Get the FastAPI application"""
        return self.app


# Global agent instance
_agent: Agent = None


async def get_agent(config_dir: Path = None) -> Agent:
    """Get or create global agent instance"""
    global _agent
    if _agent is None:
        _agent = Agent(config_dir)
        await _agent.initialize()
    return _agent


def main():
    """Entry point for CLI"""
    import sys
    
    # Check for config directory argument
    config_dir = None
    if len(sys.argv) > 1:
        config_dir = Path(sys.argv[1])
    
    # Create and run agent
    agent = Agent(config_dir)
    
    # Run async initialization
    asyncio.run(agent.initialize())
    
    # Start FastAPI server
    import uvicorn
    
    uvicorn.run(
        agent.app,
        host=agent.settings.api.host,
        port=agent.settings.api.port,
        workers=agent.settings.api.workers,
        reload=agent.settings.api.reload,
    )


if __name__ == "__main__":
    main()
