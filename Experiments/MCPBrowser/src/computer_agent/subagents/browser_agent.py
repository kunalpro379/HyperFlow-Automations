"""
Browser SubAgent: Autonomous browser automation agent.
Handles all browser-related tasks in parallel.
"""

import asyncio
import logging
import time
from typing import Any, Dict, List

from .base import SubAgent, AgentType, SubtaskDefinition, SubtaskResult
from ..adapters import AdaptiveRouter, RuntimeCategory, ActionRequest, ObservationType

logger = logging.getLogger(__name__)


class BrowserSubAgent(SubAgent):
    """
    Autonomous agent for browser automation.
    Can handle multiple browser tasks in parallel.
    """
    
    def __init__(self, agent_id: str, adapter_router: AdaptiveRouter):
        super().__init__(agent_id, AgentType.BROWSER)
        self.adapter_router = adapter_router
        self.sessions: Dict[str, Dict[str, Any]] = {}
    
    async def initialize(self, config: Dict[str, Any] = None) -> bool:
        """Initialize browser subagent"""
        await super().initialize(config)
        logger.info("Browser SubAgent ready")
        return True
    
    async def can_handle(self, subtask: SubtaskDefinition) -> bool:
        """Check if this agent can handle browser subtask"""
        if subtask.agent_type != AgentType.BROWSER:
            return False
        
        # Check if we have required capabilities
        return await super().can_handle(subtask)
    
    async def get_capability_info(self) -> Dict[str, Any]:
        """Get browser agent capabilities"""
        return {
            "agent_id": self.agent_id,
            "agent_type": AgentType.BROWSER.value,
            "capabilities": ["navigate", "click", "type", "extract", "screenshot", "verify"],
            "max_parallel_tasks": 5,  # Can handle multiple browser sessions
            "priority": 1,  # High priority
            "runtimes": ["open_browser_use", "hermes_browser", "playwright_mcp", "cua_driver"],
        }
    
    async def execute_subtask(self, subtask: SubtaskDefinition) -> SubtaskResult:
        """Execute a browser subtask autonomously"""
        start_time = time.time()
        retry_count = 0
        last_error = None
        
        try:
            # Extract parameters
            session_id = subtask.parameters.get("session_id")
            action_type = subtask.parameters.get("action_type")
            arguments = subtask.parameters.get("arguments", {})
            target = subtask.parameters.get("target")
            
            if not session_id:
                raise ValueError("session_id required for browser task")
            
            # Retry loop
            for attempt in range(subtask.max_retries):
                retry_count = attempt
                
                try:
                    # Build action request
                    request = ActionRequest(
                        session_id=session_id,
                        action_type=action_type,
                        target=target,
                        arguments=arguments,
                        timeout_ms=subtask.timeout_seconds * 1000,
                    )
                    
                    # Route to appropriate adapter
                    result = await self.adapter_router.route_action(
                        request,
                        required_capabilities=subtask.required_capabilities,
                        preferred_category=RuntimeCategory.BROWSER,
                        allow_fallback=True,
                    )
                    
                    if result.success:
                        execution_time = (time.time() - start_time) * 1000
                        
                        return SubtaskResult(
                            subtask_id=subtask.subtask_id,
                            agent_type=AgentType.BROWSER,
                            success=True,
                            result=result.data,
                            execution_time_ms=execution_time,
                            retry_count=retry_count,
                            metadata={
                                "runtime": result.runtime_id,
                                "action_type": action_type,
                                "session_id": session_id,
                            }
                        )
                    else:
                        last_error = result.error or "Unknown error"
                        logger.warning(f"Attempt {attempt + 1} failed: {last_error}")
                        
                        if attempt < subtask.max_retries - 1:
                            await asyncio.sleep(1)  # Wait before retry
                        continue
                
                except Exception as e:
                    last_error = str(e)
                    logger.error(f"Error in attempt {attempt + 1}: {e}")
                    
                    if attempt < subtask.max_retries - 1:
                        await asyncio.sleep(1)
                    continue
            
            # All retries exhausted
            execution_time = (time.time() - start_time) * 1000
            
            return SubtaskResult(
                subtask_id=subtask.subtask_id,
                agent_type=AgentType.BROWSER,
                success=False,
                error=f"Failed after {retry_count + 1} attempts: {last_error}",
                execution_time_ms=execution_time,
                retry_count=retry_count,
            )
        
        except Exception as e:
            execution_time = (time.time() - start_time) * 1000
            
            return SubtaskResult(
                subtask_id=subtask.subtask_id,
                agent_type=AgentType.BROWSER,
                success=False,
                error=f"Unexpected error: {str(e)}",
                execution_time_ms=execution_time,
                retry_count=retry_count,
            )
    
    async def health_check(self) -> bool:
        """Check browser agent health"""
        try:
            # Check if router has available adapters
            routing_info = self.adapter_router.get_routing_info()
            return routing_info.get("registered_adapters", 0) > 0
        except Exception as e:
            logger.error(f"Health check failed: {e}")
            return False
