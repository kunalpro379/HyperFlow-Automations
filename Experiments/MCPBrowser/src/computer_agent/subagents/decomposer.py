"""
Task Decomposer: Breaks complex tasks into subtasks for parallel execution.
Uses LLM to intelligently decompose and identify dependencies.
"""

import logging
from typing import Any, Dict, List, Optional
import json

from .base import SubtaskDefinition, AgentType

logger = logging.getLogger(__name__)


class TaskDecomposer:
    """
    Decomposes complex tasks into autonomous subtasks.
    Identifies dependencies, parallelization opportunities, and required agents.
    """
    
    def __init__(self, llm_router):
        self.llm_router = llm_router
    
    async def decompose(
        self,
        task_description: str,
        user_id: str,
        session_id: str,
    ) -> List[SubtaskDefinition]:
        """
        Decompose a task into subtasks for parallel execution.
        Uses LLM to intelligently break down the task.
        """
        try:
            llm = await self.llm_router.get_provider(user_id)
            
            # Prompt LLM to decompose task
            decomposition_prompt = f"""
Analyze this automation task and break it into autonomous subtasks that can be executed in parallel.

Task: {task_description}
Session ID: {session_id}

For each subtask, provide:
1. subtask_id (unique identifier)
2. agent_type (browser, desktop, verification, recovery, memory, planner, executor)
3. description (what this subtask does)
4. required_capabilities (list of needed capabilities like navigate, click, type, screenshot, extract)
5. parameters (dict of parameters for this subtask)
6. dependencies (list of subtask_ids that must complete first, or empty list)
7. timeout_seconds (max execution time)
8. max_retries (retry attempts if it fails)
9. parallel_safe (true if can run alongside others, false if must be sequential)

Respond ONLY with a JSON array of subtasks. Example format:
[
  {{
    "subtask_id": "navigate_gmail",
    "agent_type": "browser",
    "description": "Navigate to Gmail login",
    "required_capabilities": ["navigate", "screenshot"],
    "parameters": {{
      "session_id": "{session_id}",
      "action_type": "navigate",
      "arguments": {{"url": "https://gmail.com"}},
      "target": null
    }},
    "dependencies": [],
    "timeout_seconds": 30,
    "max_retries": 3,
    "parallel_safe": true
  }},
  {{
    "subtask_id": "extract_inbox",
    "agent_type": "browser",
    "description": "Extract inbox count from Gmail",
    "required_capabilities": ["extract", "screenshot"],
    "parameters": {{...}},
    "dependencies": ["navigate_gmail"],
    "timeout_seconds": 10,
    "max_retries": 2,
    "parallel_safe": true
  }}
]
"""
            
            # Get decomposition from LLM
            response = await llm.parse_json(decomposition_prompt)
            
            # Parse subtasks
            subtasks = []
            for task_data in response:
                subtask = SubtaskDefinition(
                    subtask_id=task_data.get("subtask_id"),
                    agent_type=AgentType(task_data.get("agent_type", "browser")),
                    description=task_data.get("description"),
                    required_capabilities=task_data.get("required_capabilities", []),
                    parameters=task_data.get("parameters", {}),
                    dependencies=task_data.get("dependencies", []),
                    timeout_seconds=task_data.get("timeout_seconds", 300),
                    max_retries=task_data.get("max_retries", 3),
                    parallel_safe=task_data.get("parallel_safe", True),
                )
                subtasks.append(subtask)
            
            logger.info(f"Decomposed task into {len(subtasks)} subtasks")
            return subtasks
        
        except Exception as e:
            logger.error(f"Task decomposition failed: {e}")
            # Fallback: return single subtask
            return [
                SubtaskDefinition(
                    subtask_id="default_task",
                    agent_type=AgentType.BROWSER,
                    description=task_description,
                    required_capabilities=["navigate", "click", "screenshot"],
                    parameters={
                        "session_id": session_id,
                        "task_description": task_description,
                    },
                )
            ]
    
    def analyze_dependencies(self, subtasks: List[SubtaskDefinition]) -> Dict[str, List[str]]:
        """
        Analyze task dependencies and return execution order.
        Identifies which tasks can run in parallel.
        """
        dependency_graph = {}
        
        for subtask in subtasks:
            dependency_graph[subtask.subtask_id] = subtask.dependencies or []
        
        logger.info(f"Dependency graph: {json.dumps(dependency_graph, indent=2)}")
        return dependency_graph
    
    def get_execution_phases(self, subtasks: List[SubtaskDefinition]) -> List[List[str]]:
        """
        Get execution phases - groups of tasks that can run in parallel.
        Returns list of lists, where each inner list is a phase of parallel tasks.
        """
        dependencies = self.analyze_dependencies(subtasks)
        completed = set()
        phases = []
        
        while len(completed) < len(subtasks):
            current_phase = []
            
            for subtask_id, deps in dependencies.items():
                if subtask_id in completed:
                    continue
                
                # Check if all dependencies are completed
                if all(dep in completed for dep in deps):
                    current_phase.append(subtask_id)
            
            if not current_phase:
                logger.warning("Circular dependency detected!")
                break
            
            phases.append(current_phase)
            completed.update(current_phase)
        
        logger.info(f"Execution phases: {phases}")
        return phases


class ParallelExecutor:
    """
    Executes subtasks in parallel respecting dependencies.
    Uses MultiAgentPool for autonomous execution.
    """
    
    def __init__(self, agent_pool):
        self.agent_pool = agent_pool
    
    async def execute_with_dependencies(
        self,
        subtasks: List[SubtaskDefinition],
        decomposer: TaskDecomposer,
    ) -> Dict[str, Any]:
        """
        Execute subtasks in parallel respecting dependencies.
        Returns results organized by execution phase.
        """
        # Get execution phases
        phases = decomposer.get_execution_phases(subtasks)
        
        # Map subtask_id to subtask object
        subtask_map = {st.subtask_id: st for st in subtasks}
        
        all_results = {}
        
        # Execute each phase sequentially, but tasks within phase are parallel
        for phase_num, phase_tasks in enumerate(phases):
            logger.info(f"Starting execution phase {phase_num + 1} with {len(phase_tasks)} tasks")
            
            # Submit all tasks in this phase
            phase_subtasks = [subtask_map[task_id] for task_id in phase_tasks]
            await self.agent_pool.submit_subtasks(phase_subtasks)
            
            # Wait for all tasks in this phase to complete
            results = await self.agent_pool.get_results(phase_tasks)
            all_results.update(results)
            
            logger.info(f"Phase {phase_num + 1} completed: {len(results)} results")
        
        return all_results
