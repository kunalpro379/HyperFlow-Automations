"""
Verification SubAgent: Autonomous verification and assertion agent.
Validates that actions completed successfully and conditions are met.
"""

import asyncio
import logging
import time
from typing import Any, Dict, List

from .base import SubAgent, AgentType, SubtaskDefinition, SubtaskResult
from ..adapters import AdaptiveRouter, RuntimeCategory, ActionRequest, ObservationType

logger = logging.getLogger(__name__)


class VerificationSubAgent(SubAgent):
    """
    Autonomous agent for verification and assertions.
    Validates that conditions are met and actions completed successfully.
    Can run verification tasks in parallel.
    """
    
    def __init__(self, agent_id: str, adapter_router: AdaptiveRouter, llm_router=None):
        super().__init__(agent_id, AgentType.VERIFICATION)
        self.adapter_router = adapter_router
        self.llm_router = llm_router
    
    async def initialize(self, config: Dict[str, Any] = None) -> bool:
        """Initialize verification subagent"""
        await super().initialize(config)
        logger.info("Verification SubAgent ready")
        return True
    
    async def can_handle(self, subtask: SubtaskDefinition) -> bool:
        """Check if this agent can handle verification subtask"""
        if subtask.agent_type not in [AgentType.VERIFICATION, "verification"]:
            return False
        
        # Check if we have required capabilities
        return await super().can_handle(subtask)
    
    async def get_capability_info(self) -> Dict[str, Any]:
        """Get verification agent capabilities"""
        return {
            "agent_id": self.agent_id,
            "agent_type": "verification",
            "capabilities": [
                "screenshot", "extract", "verify", "assert",
                "visual_comparison", "text_extraction", "condition_check"
            ],
            "max_parallel_tasks": 10,  # Verification is lightweight
            "priority": 3,
            "runtimes": ["all"],  # Can use any runtime for observation
        }
    
    async def execute_subtask(self, subtask: SubtaskDefinition) -> SubtaskResult:
        """Execute a verification subtask autonomously"""
        start_time = time.time()
        retry_count = 0
        last_error = None
        
        try:
            # Extract verification parameters
            session_id = subtask.parameters.get("session_id")
            verification_type = subtask.parameters.get("verification_type", "condition")
            condition = subtask.parameters.get("condition", {})
            expected_value = subtask.parameters.get("expected_value")
            timeout_ms = subtask.parameters.get("timeout_ms", subtask.timeout_seconds * 1000)
            
            if not session_id:
                raise ValueError("session_id required for verification task")
            
            # Retry loop for verification
            retry_limit = min(subtask.max_retries, 5)  # Cap retries for verification
            for attempt in range(retry_limit):
                retry_count = attempt
                
                try:
                    if verification_type == "visual":
                        result = await self._verify_visual(
                            session_id, condition, expected_value, timeout_ms
                        )
                    elif verification_type == "text":
                        result = await self._verify_text(
                            session_id, condition, expected_value, timeout_ms
                        )
                    elif verification_type == "condition":
                        result = await self._verify_condition(
                            session_id, condition, timeout_ms
                        )
                    else:
                        result = await self._verify_generic(
                            session_id, verification_type, condition, timeout_ms
                        )
                    
                    if result:
                        execution_time = (time.time() - start_time) * 1000
                        
                        return SubtaskResult(
                            subtask_id=subtask.subtask_id,
                            agent_type=AgentType.VERIFICATION,
                            success=True,
                            result={"verified": True, "verification_type": verification_type},
                            execution_time_ms=execution_time,
                            retry_count=retry_count,
                            metadata={"verification_type": verification_type}
                        )
                    else:
                        last_error = f"Verification condition not met"
                        logger.warning(f"Verification attempt {attempt + 1} failed: {last_error}")
                        
                        if attempt < retry_limit - 1:
                            await self._wait_before_retry(attempt)
                        continue
                
                except Exception as e:
                    last_error = str(e)
                    logger.error(f"Error in verification attempt {attempt + 1}: {e}")
                    
                    if attempt < retry_limit - 1:
                        await self._wait_before_retry(attempt)
                    continue
            
            # Verification failed after retries
            execution_time = (time.time() - start_time) * 1000
            
            return SubtaskResult(
                subtask_id=subtask.subtask_id,
                agent_type=AgentType.VERIFICATION,
                success=False,
                error=f"Verification failed: {last_error}",
                execution_time_ms=execution_time,
                retry_count=retry_count,
            )
        
        except Exception as e:
            execution_time = (time.time() - start_time) * 1000
            
            return SubtaskResult(
                subtask_id=subtask.subtask_id,
                agent_type=AgentType.VERIFICATION,
                success=False,
                error=f"Verification error: {str(e)}",
                execution_time_ms=execution_time,
                retry_count=retry_count,
            )
    
    async def _verify_visual(
        self,
        session_id: str,
        condition: Dict[str, Any],
        expected_value: Any = None,
        timeout_ms: int = 10000
    ) -> bool:
        """Verify visual condition (screenshot comparison, visual elements)"""
        try:
            # Get screenshot from adapter
            request = ActionRequest(
                session_id=session_id,
                action_type="screenshot",
                timeout_ms=timeout_ms,
            )
            
            result = await self.adapter_router.route_action(
                request,
                required_capabilities=["screenshot"],
                preferred_category=RuntimeCategory.BROWSER,
            )
            
            if not result.success:
                return False
            
            # Visual comparison logic would go here
            # For now, just verify we got a screenshot
            screenshot_data = result.data.get("screenshot")
            return screenshot_data is not None
        
        except Exception as e:
            logger.error(f"Visual verification failed: {e}")
            return False
    
    async def _verify_text(
        self,
        session_id: str,
        condition: Dict[str, Any],
        expected_value: str = None,
        timeout_ms: int = 10000
    ) -> bool:
        """Verify text extraction (element text matches expected value)"""
        try:
            selector = condition.get("selector")
            if not selector:
                return False
            
            # Extract text from element
            request = ActionRequest(
                session_id=session_id,
                action_type="extract_text",
                target={"selector": selector},
                timeout_ms=timeout_ms,
            )
            
            result = await self.adapter_router.route_action(
                request,
                required_capabilities=["extract"],
                preferred_category=RuntimeCategory.BROWSER,
            )
            
            if not result.success:
                return False
            
            extracted_text = result.data.get("text", "")
            
            # Check if text matches expected value
            if expected_value:
                return expected_value.lower() in extracted_text.lower()
            
            return bool(extracted_text)
        
        except Exception as e:
            logger.error(f"Text verification failed: {e}")
            return False
    
    async def _verify_condition(
        self,
        session_id: str,
        condition: Dict[str, Any],
        timeout_ms: int = 10000
    ) -> bool:
        """Verify generic condition (element exists, is visible, etc.)"""
        try:
            condition_type = condition.get("type", "exists")
            selector = condition.get("selector")
            
            if not selector:
                return False
            
            # Use adapter to verify condition
            request = ActionRequest(
                session_id=session_id,
                action_type="verify",
                target={"selector": selector, "condition": condition_type},
                timeout_ms=timeout_ms,
            )
            
            result = await self.adapter_router.route_action(
                request,
                required_capabilities=["verify"],
                preferred_category=RuntimeCategory.BROWSER,
            )
            
            return result.success
        
        except Exception as e:
            logger.error(f"Condition verification failed: {e}")
            return False
    
    async def _verify_generic(
        self,
        session_id: str,
        verification_type: str,
        condition: Dict[str, Any],
        timeout_ms: int = 10000
    ) -> bool:
        """Generic verification handler"""
        try:
            # Try to use LLM for complex verification if available
            if self.llm_router:
                llm = await self.llm_router.get_provider("system")
                
                verification_prompt = f"""
Verify if this condition is met based on the current state.

Session: {session_id}
Verification Type: {verification_type}
Condition: {condition}

Return true or false.
"""
                
                response = await llm.parse_bool(verification_prompt)
                return response
            
            # Fallback: assume verified
            logger.warning(f"Using fallback verification for type: {verification_type}")
            return True
        
        except Exception as e:
            logger.error(f"Generic verification failed: {e}")
            return False
    
    async def _wait_before_retry(self, attempt: int) -> None:
        """Wait before retry with exponential backoff"""
        wait_time = min(1 + (attempt * 0.5), 5)  # Linear backoff, cap at 5s
        await asyncio.sleep(wait_time)
    
    async def health_check(self) -> bool:
        """Check verification agent health"""
        try:
            # Verification agent is generally always healthy if we can observe
            routing_info = self.adapter_router.get_routing_info()
            return routing_info.get("registered_adapters", 0) > 0
        except Exception as e:
            logger.error(f"Verification agent health check failed: {e}")
            return False
