"""
Desktop SubAgent: Autonomous desktop automation agent.
Handles Windows UI, application control, and system-level tasks.
"""

import asyncio
import logging
import time
from typing import Any, Dict, List

from .base import SubAgent, AgentType, SubtaskDefinition, SubtaskResult
from ..adapters import AdaptiveRouter, RuntimeCategory, ActionRequest, ObservationType

logger = logging.getLogger(__name__)


class DesktopSubAgent(SubAgent):
    """
    Autonomous agent for desktop automation.
    Handles Windows UI, application control, and system tasks.
    Can manage multiple desktop sessions in parallel.
    """
    
    def __init__(self, agent_id: str, adapter_router: AdaptiveRouter):
        super().__init__(agent_id, AgentType.DESKTOP)
        self.adapter_router = adapter_router
        self.sessions: Dict[str, Dict[str, Any]] = {}
    
    async def initialize(self, config: Dict[str, Any] = None) -> bool:
        """Initialize desktop subagent"""
        await super().initialize(config)
        logger.info("Desktop SubAgent ready")
        return True
    
    async def can_handle(self, subtask: SubtaskDefinition) -> bool:
        """Check if this agent can handle desktop subtask"""
        if subtask.agent_type != AgentType.DESKTOP:
            return False
        
        # Check if we have required capabilities
        return await super().can_handle(subtask)
    
    async def get_capability_info(self) -> Dict[str, Any]:
        """Get desktop agent capabilities"""
        return {
            "agent_id": self.agent_id,
            "agent_type": AgentType.DESKTOP.value,
            "capabilities": [
                "click", "type", "screenshot", "extract", "verify",
                "window_control", "application_launch", "system_commands"
            ],
            "max_parallel_tasks": 3,  # Desktop tasks are more resource-intensive
            "priority": 2,
            "runtimes": ["windows_mcp", "ufo", "cua_driver", "hermes_desktop"],
            "supported_os": ["windows", "linux"],
        }
    
    async def execute_subtask(self, subtask: SubtaskDefinition) -> SubtaskResult:
        """Execute a desktop subtask autonomously"""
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
                raise ValueError("session_id required for desktop task")
            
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
                    
                    # Route to appropriate desktop adapter
                    result = await self.adapter_router.route_action(
                        request,
                        required_capabilities=subtask.required_capabilities,
                        preferred_category=RuntimeCategory.DESKTOP,
                        allow_fallback=True,
                    )
                    
                    if result.success:
                        execution_time = (time.time() - start_time) * 1000
                        
                        return SubtaskResult(
                            subtask_id=subtask.subtask_id,
                            agent_type=AgentType.DESKTOP,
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
                        logger.warning(f"Desktop task attempt {attempt + 1} failed: {last_error}")
                        
                        if attempt < subtask.max_retries - 1:
                            await self._wait_with_backoff(attempt)
                        continue
                
                except Exception as e:
                    last_error = str(e)
                    logger.error(f"Error in desktop task attempt {attempt + 1}: {e}")
                    
                    if attempt < subtask.max_retries - 1:
                        await self._wait_with_backoff(attempt)
                    continue
            
            # All retries exhausted
            execution_time = (time.time() - start_time) * 1000
            
            return SubtaskResult(
                subtask_id=subtask.subtask_id,
                agent_type=AgentType.DESKTOP,
                success=False,
                error=f"Failed after {retry_count + 1} attempts: {last_error}",
                execution_time_ms=execution_time,
                retry_count=retry_count,
            )
        
        except Exception as e:
            execution_time = (time.time() - start_time) * 1000
            
            return SubtaskResult(
                subtask_id=subtask.subtask_id,
                agent_type=AgentType.DESKTOP,
                success=False,
                error=f"Unexpected error: {str(e)}",
                execution_time_ms=execution_time,
                retry_count=retry_count,
            )
    
    async def _wait_with_backoff(self, attempt: int) -> None:
        """Exponential backoff wait between retries"""
        wait_time = min(2 ** attempt, 30)  # Cap at 30 seconds
        await asyncio.sleep(wait_time)
    
    async def health_check(self) -> bool:
        """Check desktop agent health"""
        try:
            # Check if router has available adapters for desktop
            routing_info = self.adapter_router.get_routing_info()
            desktop_adapters = routing_info.get("desktop_adapters", 0)
            return desktop_adapters > 0
        except Exception as e:
            logger.error(f"Desktop agent health check failed: {e}")
            return False
