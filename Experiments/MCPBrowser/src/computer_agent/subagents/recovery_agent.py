"""
Recovery SubAgent: Autonomous error recovery and remediation agent.
Handles failure recovery, state cleanup, and alternative action paths.
"""

import asyncio
import logging
import time
from typing import Any, Dict, List, Optional

from .base import SubAgent, AgentType, SubtaskDefinition, SubtaskResult
from ..adapters import AdaptiveRouter, RuntimeCategory, ActionRequest

logger = logging.getLogger(__name__)


class RecoverySubAgent(SubAgent):
    """
    Autonomous agent for error recovery and remediation.
    Handles failure recovery, state cleanup, and alternative paths.
    """
    
    def __init__(self, agent_id: str, adapter_router: AdaptiveRouter, llm_router=None):
        super().__init__(agent_id, AgentType.RECOVERY)
        self.adapter_router = adapter_router
        self.llm_router = llm_router
        self.recovery_strategies: Dict[str, List[str]] = {
            "navigation_timeout": ["refresh", "back", "navigate_home"],
            "element_not_found": ["screenshot", "wait_and_retry", "use_xpath"],
            "stale_element": ["refresh", "take_screenshot", "click_retry"],
            "permission_denied": ["logout_login", "use_guest", "report_error"],
            "connection_lost": ["reconnect", "refresh", "notify_user"],
            "resource_exhausted": ["clear_cache", "restart", "wait"],
        }
    
    async def initialize(self, config: Dict[str, Any] = None) -> bool:
        """Initialize recovery subagent"""
        await super().initialize(config)
        logger.info("Recovery SubAgent ready")
        return True
    
    async def can_handle(self, subtask: SubtaskDefinition) -> bool:
        """Check if this agent can handle recovery subtask"""
        if subtask.agent_type not in [AgentType.RECOVERY, "recovery"]:
            return False
        
        return await super().can_handle(subtask)
    
    async def get_capability_info(self) -> Dict[str, Any]:
        """Get recovery agent capabilities"""
        return {
            "agent_id": self.agent_id,
            "agent_type": "recovery",
            "capabilities": [
                "error_diagnosis", "state_recovery", "alternative_path",
                "cleanup", "retry", "fallback", "notification"
            ],
            "max_parallel_tasks": 5,
            "priority": 4,
            "recovery_strategies": list(self.recovery_strategies.keys()),
        }
    
    async def execute_subtask(self, subtask: SubtaskDefinition) -> SubtaskResult:
        """Execute a recovery subtask autonomously"""
        start_time = time.time()
        
        try:
            # Extract recovery parameters
            session_id = subtask.parameters.get("session_id")
            error_type = subtask.parameters.get("error_type")
            original_action = subtask.parameters.get("original_action", {})
            context = subtask.parameters.get("context", {})
            
            if not session_id or not error_type:
                raise ValueError("session_id and error_type required for recovery task")
            
            logger.info(f"Attempting recovery for error: {error_type}")
            
            # Get recovery strategies for this error
            strategies = self.recovery_strategies.get(
                error_type,
                self.recovery_strategies.get("connection_lost")  # Default fallback
            )
            
            # Try each recovery strategy
            last_error = None
            for strategy_num, strategy in enumerate(strategies):
                try:
                    logger.info(f"Trying recovery strategy {strategy_num + 1}/{len(strategies)}: {strategy}")
                    
                    result = await self._execute_recovery_strategy(
                        session_id,
                        strategy,
                        error_type,
                        original_action,
                        context,
                    )
                    
                    if result:
                        execution_time = (time.time() - start_time) * 1000
                        
                        return SubtaskResult(
                            subtask_id=subtask.subtask_id,
                            agent_type=AgentType.RECOVERY,
                            success=True,
                            result={
                                "recovered": True,
                                "strategy_used": strategy,
                                "error_type": error_type,
                            },
                            execution_time_ms=execution_time,
                            metadata={
                                "recovery_strategy": strategy,
                                "error_type": error_type,
                            }
                        )
                
                except Exception as e:
                    last_error = str(e)
                    logger.warning(f"Strategy {strategy} failed: {e}")
                    continue
            
            # All recovery strategies failed
            execution_time = (time.time() - start_time) * 1000
            
            return SubtaskResult(
                subtask_id=subtask.subtask_id,
                agent_type=AgentType.RECOVERY,
                success=False,
                error=f"Recovery failed after {len(strategies)} strategies: {last_error}",
                execution_time_ms=execution_time,
                metadata={"attempted_strategies": len(strategies)}
            )
        
        except Exception as e:
            execution_time = (time.time() - start_time) * 1000
            
            return SubtaskResult(
                subtask_id=subtask.subtask_id,
                agent_type=AgentType.RECOVERY,
                success=False,
                error=f"Recovery execution error: {str(e)}",
                execution_time_ms=execution_time,
            )
    
    async def _execute_recovery_strategy(
        self,
        session_id: str,
        strategy: str,
        error_type: str,
        original_action: Dict[str, Any],
        context: Dict[str, Any],
    ) -> bool:
        """Execute a specific recovery strategy"""
        
        if strategy == "refresh":
            return await self._strategy_refresh(session_id)
        
        elif strategy == "back":
            return await self._strategy_go_back(session_id)
        
        elif strategy == "navigate_home":
            return await self._strategy_navigate_home(session_id)
        
        elif strategy == "screenshot":
            return await self._strategy_screenshot(session_id)
        
        elif strategy == "wait_and_retry":
            return await self._strategy_wait_and_retry(session_id, original_action)
        
        elif strategy == "use_xpath":
            return await self._strategy_use_xpath(session_id, original_action, context)
        
        elif strategy == "logout_login":
            return await self._strategy_logout_login(session_id, context)
        
        elif strategy == "use_guest":
            return await self._strategy_use_guest(session_id)
        
        elif strategy == "reconnect":
            return await self._strategy_reconnect(session_id)
        
        elif strategy == "clear_cache":
            return await self._strategy_clear_cache(session_id)
        
        elif strategy == "restart":
            return await self._strategy_restart(session_id)
        
        elif strategy == "wait":
            return await self._strategy_wait(session_id)
        
        elif strategy == "click_retry":
            return await self._strategy_click_retry(session_id, original_action)
        
        elif strategy == "report_error":
            return await self._strategy_report_error(session_id, error_type)
        
        elif strategy == "notify_user":
            return await self._strategy_notify_user(session_id, error_type)
        
        else:
            logger.warning(f"Unknown recovery strategy: {strategy}")
            return False
    
    # Recovery strategy implementations
    
    async def _strategy_refresh(self, session_id: str) -> bool:
        """Refresh the page"""
        try:
            request = ActionRequest(
                session_id=session_id,
                action_type="refresh",
                timeout_ms=10000,
            )
            
            result = await self.adapter_router.route_action(
                request,
                required_capabilities=["navigate"],
                preferred_category=RuntimeCategory.BROWSER,
            )
            
            return result.success
        except Exception as e:
            logger.error(f"Refresh strategy failed: {e}")
            return False
    
    async def _strategy_go_back(self, session_id: str) -> bool:
        """Go back in browser history"""
        try:
            request = ActionRequest(
                session_id=session_id,
                action_type="navigate",
                arguments={"action": "back"},
                timeout_ms=10000,
            )
            
            result = await self.adapter_router.route_action(
                request,
                required_capabilities=["navigate"],
                preferred_category=RuntimeCategory.BROWSER,
            )
            
            return result.success
        except Exception as e:
            logger.error(f"Go back strategy failed: {e}")
            return False
    
    async def _strategy_navigate_home(self, session_id: str) -> bool:
        """Navigate to home page"""
        try:
            request = ActionRequest(
                session_id=session_id,
                action_type="navigate",
                arguments={"url": "about:blank"},
                timeout_ms=10000,
            )
            
            result = await self.adapter_router.route_action(
                request,
                required_capabilities=["navigate"],
                preferred_category=RuntimeCategory.BROWSER,
            )
            
            return result.success
        except Exception as e:
            logger.error(f"Navigate home strategy failed: {e}")
            return False
    
    async def _strategy_screenshot(self, session_id: str) -> bool:
        """Take a screenshot to get current state"""
        try:
            request = ActionRequest(
                session_id=session_id,
                action_type="screenshot",
                timeout_ms=5000,
            )
            
            result = await self.adapter_router.route_action(
                request,
                required_capabilities=["screenshot"],
            )
            
            return result.success
        except Exception as e:
            logger.error(f"Screenshot strategy failed: {e}")
            return False
    
    async def _strategy_wait_and_retry(self, session_id: str, original_action: Dict[str, Any]) -> bool:
        """Wait and retry the original action"""
        try:
            import asyncio
            await asyncio.sleep(2)  # Wait 2 seconds
            
            request = ActionRequest(
                session_id=session_id,
                action_type=original_action.get("action_type", "click"),
                target=original_action.get("target"),
                arguments=original_action.get("arguments", {}),
                timeout_ms=15000,
            )
            
            result = await self.adapter_router.route_action(request)
            return result.success
        except Exception as e:
            logger.error(f"Wait and retry strategy failed: {e}")
            return False
    
    async def _strategy_use_xpath(self, session_id: str, original_action: Dict[str, Any], context: Dict[str, Any]) -> bool:
        """Try using XPath instead of original selector"""
        try:
            xpath = context.get("fallback_xpath")
            if not xpath:
                return False
            
            request = ActionRequest(
                session_id=session_id,
                action_type=original_action.get("action_type", "click"),
                target={"xpath": xpath},
                arguments=original_action.get("arguments", {}),
                timeout_ms=15000,
            )
            
            result = await self.adapter_router.route_action(request)
            return result.success
        except Exception as e:
            logger.error(f"XPath strategy failed: {e}")
            return False
    
    async def _strategy_logout_login(self, session_id: str, context: Dict[str, Any]) -> bool:
        """Logout and login again"""
        logger.info("Logout/login strategy: would need user credentials from context")
        # This would need credentials from context
        return False
    
    async def _strategy_use_guest(self, session_id: str) -> bool:
        """Try accessing as guest user"""
        logger.info("Guest access strategy: application-specific implementation needed")
        return False
    
    async def _strategy_reconnect(self, session_id: str) -> bool:
        """Reconnect session"""
        try:
            # Close and recreate session
            await self.adapter_router.route_action(
                ActionRequest(
                    session_id=session_id,
                    action_type="close_session",
                    timeout_ms=5000,
                ),
                allow_fallback=False,
            )
            
            import asyncio
            await asyncio.sleep(1)
            
            # Reconnect
            request = ActionRequest(
                session_id=session_id,
                action_type="create_session",
                timeout_ms=10000,
            )
            
            result = await self.adapter_router.route_action(request)
            return result.success
        except Exception as e:
            logger.error(f"Reconnect strategy failed: {e}")
            return False
    
    async def _strategy_clear_cache(self, session_id: str) -> bool:
        """Clear browser cache"""
        try:
            request = ActionRequest(
                session_id=session_id,
                action_type="clear_cache",
                timeout_ms=10000,
            )
            
            result = await self.adapter_router.route_action(request)
            return result.success
        except Exception as e:
            logger.error(f"Clear cache strategy failed: {e}")
            return False
    
    async def _strategy_restart(self, session_id: str) -> bool:
        """Restart the application/session"""
        logger.info("Restart strategy: application-specific implementation needed")
        return False
    
    async def _strategy_wait(self, session_id: str) -> bool:
        """Just wait"""
        try:
            import asyncio
            await asyncio.sleep(5)
            return True
        except Exception:
            return False
    
    async def _strategy_click_retry(self, session_id: str, original_action: Dict[str, Any]) -> bool:
        """Retry click on element"""
        try:
            import asyncio
            await asyncio.sleep(1)
            
            # Retry with scroll into view
            request = ActionRequest(
                session_id=session_id,
                action_type="click",
                target=original_action.get("target"),
                arguments={"scroll_into_view": True},
                timeout_ms=15000,
            )
            
            result = await self.adapter_router.route_action(request)
            return result.success
        except Exception as e:
            logger.error(f"Click retry strategy failed: {e}")
            return False
    
    async def _strategy_report_error(self, session_id: str, error_type: str) -> bool:
        """Report error (for logging/monitoring)"""
        logger.warning(f"Error reported for session {session_id}: {error_type}")
        return True
    
    async def _strategy_notify_user(self, session_id: str, error_type: str) -> bool:
        """Notify user of error"""
        logger.info(f"User notification: {error_type} in session {session_id}")
        return True
    
    async def health_check(self) -> bool:
        """Check recovery agent health"""
        try:
            # Recovery agent is generally always healthy
            return True
        except Exception as e:
            logger.error(f"Recovery agent health check failed: {e}")
            return False
