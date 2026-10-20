"""
Base SubAgent: Specialized autonomous agents for specific domains.
Each subagent is independently capable and can be parallelized.
"""

import asyncio
import logging
from typing import Any, Dict, List, Optional
from dataclasses import dataclass
from enum import Enum
import json

logger = logging.getLogger(__name__)


class AgentType(str, Enum):
    """Types of specialized subagents"""
    BROWSER = "browser"           # Browser automation
    DESKTOP = "desktop"           # Desktop UI automation
    VERIFICATION = "verification" # Result verification
    RECOVERY = "recovery"         # Error recovery
    MEMORY = "memory"             # Task memory & history
    PLANNER = "planner"           # High-level planning
    EXECUTOR = "executor"         # Action execution


@dataclass
class SubtaskDefinition:
    """Definition of a subtask for a subagent"""
    
    subtask_id: str
    agent_type: AgentType
    description: str
    required_capabilities: List[str]
    parameters: Dict[str, Any]
    dependencies: List[str] = None  # IDs of subtasks that must complete first
    timeout_seconds: int = 300
    max_retries: int = 3
    parallel_safe: bool = True  # Can run alongside other subtasks
    
    def __post_init__(self):
        if self.dependencies is None:
            self.dependencies = []


@dataclass
class SubtaskResult:
    """Result from executing a subtask"""
    
    subtask_id: str
    agent_type: AgentType
    success: bool
    result: Any = None
    error: Optional[str] = None
    execution_time_ms: float = 0
    retry_count: int = 0
    metadata: Dict[str, Any] = None
    
    def __post_init__(self):
        if self.metadata is None:
            self.metadata = {}


class SubAgent:
    """
    Base class for all specialized subagents.
    Each subagent focuses on specific domain and executes autonomously.
    """
    
    def __init__(self, agent_id: str, agent_type: AgentType):
        self.agent_id = agent_id
        self.agent_type = agent_type
        self.is_running = False
        self.task_queue: asyncio.Queue = None
        self.results: Dict[str, SubtaskResult] = {}
    
    async def initialize(self, config: Dict[str, Any] = None) -> bool:
        """Initialize the subagent"""
        logger.info(f"Initializing {self.agent_type} subagent: {self.agent_id}")
        self.task_queue = asyncio.Queue()
        return True
    
    async def shutdown(self) -> None:
        """Shutdown the subagent"""
        logger.info(f"Shutting down {self.agent_type} subagent: {self.agent_id}")
        self.is_running = False
    
    async def execute_subtask(self, subtask: SubtaskDefinition) -> SubtaskResult:
        """
        Execute a subtask autonomously.
        Override in subclass for specific implementation.
        """
        raise NotImplementedError
    
    async def can_handle(self, subtask: SubtaskDefinition) -> bool:
        """Check if this subagent can handle the subtask"""
        return subtask.agent_type == self.agent_type
    
    async def get_capability_info(self) -> Dict[str, Any]:
        """Get information about this agent's capabilities"""
        return {
            "agent_id": self.agent_id,
            "agent_type": self.agent_type.value,
            "capabilities": [],  # Override in subclass
            "max_parallel_tasks": 1,
            "priority": 5,
        }
    
    async def health_check(self) -> bool:
        """Check if subagent is healthy"""
        return True
    
    async def process_queue(self) -> None:
        """
        Main loop: Process subtasks from queue autonomously.
        Call this in a background task for the subagent to run autonomously.
        """
        self.is_running = True
        logger.info(f"Starting autonomous processing for {self.agent_type} subagent")
        
        try:
            while self.is_running:
                try:
                    # Get next subtask with timeout
                    subtask = await asyncio.wait_for(
                        self.task_queue.get(),
                        timeout=1.0
                    )
                    
                    # Execute subtask
                    result = await self.execute_subtask(subtask)
                    self.results[subtask.subtask_id] = result
                    
                    logger.info(
                        f"Subtask completed: {subtask.subtask_id} "
                        f"(success: {result.success}, time: {result.execution_time_ms}ms)"
                    )
                    
                except asyncio.TimeoutError:
                    # Queue is empty, continue waiting
                    continue
                    
                except Exception as e:
                    logger.error(f"Error processing subtask: {e}")
        
        finally:
            logger.info(f"Stopped autonomous processing for {self.agent_type} subagent")
            self.is_running = False
    
    async def submit_subtask(self, subtask: SubtaskDefinition) -> None:
        """Submit a subtask for autonomous execution"""
        await self.task_queue.put(subtask)
    
    def get_result(self, subtask_id: str) -> Optional[SubtaskResult]:
        """Get result of completed subtask"""
        return self.results.get(subtask_id)
    
    async def wait_for_result(self, subtask_id: str, timeout_seconds: int = 300) -> Optional[SubtaskResult]:
        """Wait for a subtask result"""
        start_time = asyncio.get_event_loop().time()
        
        while True:
            result = self.get_result(subtask_id)
            if result:
                return result
            
            elapsed = asyncio.get_event_loop().time() - start_time
            if elapsed > timeout_seconds:
                logger.error(f"Timeout waiting for subtask: {subtask_id}")
                return None
            
            await asyncio.sleep(0.1)


class MultiAgentPool:
    """
    Pool of subagents that work autonomously in parallel.
    Manages task distribution and result coordination.
    """
    
    def __init__(self):
        self.agents: Dict[str, SubAgent] = {}
        self.agent_tasks: Dict[str, asyncio.Task] = {}  # Background tasks
        self.task_assignments: Dict[str, str] = {}  # subtask_id -> agent_id
    
    async def register_agent(self, agent: SubAgent) -> None:
        """Register a subagent"""
        self.agents[agent.agent_id] = agent
        await agent.initialize()
        logger.info(f"Registered subagent: {agent.agent_id}")
    
    async def start_all_agents(self) -> None:
        """Start all agents running autonomously"""
        for agent_id, agent in self.agents.items():
            task = asyncio.create_task(agent.process_queue())
            self.agent_tasks[agent_id] = task
            logger.info(f"Started autonomous loop for agent: {agent_id}")
    
    async def stop_all_agents(self) -> None:
        """Stop all agents"""
        for agent in self.agents.values():
            await agent.shutdown()
        
        for task in self.agent_tasks.values():
            task.cancel()
            try:
                await task
            except asyncio.CancelledError:
                pass
    
    async def submit_subtasks(self, subtasks: List[SubtaskDefinition]) -> None:
        """
        Submit multiple subtasks for parallel execution.
        Router automatically assigns each to appropriate subagent.
        """
        for subtask in subtasks:
            # Find best agent for this subtask
            best_agent = None
            for agent in self.agents.values():
                if await agent.can_handle(subtask):
                    best_agent = agent
                    break
            
            if not best_agent:
                logger.error(f"No agent found for subtask: {subtask.subtask_id}")
                continue
            
            # Submit to agent's queue
            await best_agent.submit_subtask(subtask)
            self.task_assignments[subtask.subtask_id] = best_agent.agent_id
            logger.info(f"Submitted {subtask.subtask_id} to agent {best_agent.agent_id}")
    
    async def get_results(self, subtask_ids: List[str], timeout_seconds: int = 300) -> Dict[str, SubtaskResult]:
        """
        Get results for multiple subtasks.
        Waits for all to complete or timeout.
        """
        results = {}
        
        async def get_with_timeout(subtask_id: str):
            agent_id = self.task_assignments.get(subtask_id)
            if not agent_id:
                return None
            
            agent = self.agents.get(agent_id)
            if not agent:
                return None
            
            return await agent.wait_for_result(subtask_id, timeout_seconds)
        
        # Wait for all results in parallel
        tasks = [get_with_timeout(subtask_id) for subtask_id in subtask_ids]
        task_results = await asyncio.gather(*tasks, return_exceptions=False)
        
        for subtask_id, result in zip(subtask_ids, task_results):
            if result:
                results[subtask_id] = result
        
        return results
    
    async def get_pool_stats(self) -> Dict[str, Any]:
        """Get statistics about the agent pool"""
        stats = {
            "total_agents": len(self.agents),
            "running_agents": sum(1 for a in self.agents.values() if a.is_running),
            "agents": {},
        }
        
        for agent_id, agent in self.agents.items():
            caps = await agent.get_capability_info()
            stats["agents"][agent_id] = {
                "type": agent.agent_type.value,
                "healthy": await agent.health_check(),
                "completed_tasks": len(agent.results),
                "capabilities": caps.get("capabilities", []),
            }
        
        return stats
