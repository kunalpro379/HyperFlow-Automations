"""Task execution endpoints"""

import logging
import uuid

from fastapi import APIRouter, Request, HTTPException, BackgroundTasks
from pydantic import BaseModel
from ..schemas import TaskRequest, TaskResponse

logger = logging.getLogger(__name__)

router = APIRouter()

# Track running tasks
_tasks = {}
_pending_responses = {}


class HumanFeedbackRequest(BaseModel):
    """Human response model for agent clarification"""
    response: str


@router.post("", response_model=TaskResponse)
@router.post("/", response_model=TaskResponse)
@router.post("/execute", response_model=TaskResponse)
async def execute_task(request: Request, task_req: TaskRequest, background_tasks: BackgroundTasks):
    """Execute a task"""
    agent = request.app.state.agent
    
    try:
        # Auto-cancel any previous still-running task to prevent overlapping browser interactions
        from ...agents.state import TaskStatus
        for prev_id, prev_state in list(_tasks.items()):
            if prev_state.status in [TaskStatus.PENDING, TaskStatus.PLANNING, TaskStatus.EXECUTING, TaskStatus.RECOVERING]:
                logger.info(f"Auto-cancelling previous running task {prev_id} to prioritize new task")
                prev_state.status = TaskStatus.CANCELLED

        # Create session if needed or reuse existing
        session_id = task_req.session_id
        if not session_id:
            user_sessions = await agent.session_manager.list_sessions(user_id=task_req.user_id, active_only=True)
            if user_sessions:
                session_id = user_sessions[0].session_id
            else:
                session = await agent.session_manager.create_session(task_req.user_id)
                session_id = session.session_id
        
        # Create task
        task_id = str(uuid.uuid4())
        
        from ...agents.state import AgentState
        state = AgentState(
            task_id=task_id,
            user_id=task_req.user_id,
            session_id=session_id,
            task_description=task_req.get_description(),
        )
        
        # Check explicit or implicit desktop category
        req_type = getattr(task_req, "task_type", None) or getattr(task_req, "type", None)
        desc_lower = state.task_description.lower()
        if req_type == "desktop" or any(w in desc_lower for w in ["file explorer", "explorer", "folder", "desktop", "local pdf", "downloads", "download folder"]):
            state.required_runtime_category = "desktop"
            state.context["task_type"] = "desktop"
        else:
            state.required_runtime_category = req_type or "browser"
            state.context["task_type"] = state.required_runtime_category
        
        # Run task in background
        background_tasks.add_task(
            _execute_task_background,
            agent,
            state,
            task_id,
        )
        
        # Store task reference
        _tasks[task_id] = state
        
        return TaskResponse(
            task_id=task_id,
            status=state.status.value,
            created_at=state.created_at,
        )
        
    except Exception as e:
        logger.error(f"Task creation failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


async def _execute_task_background(agent, state, task_id):
    """Execute task in background"""
    try:
        result = await agent.agent_graph.execute(state)
        _tasks[task_id] = result
    except Exception as e:
        logger.error(f"Background task execution failed: {e}")
        state.mark_failed(str(e))
        _tasks[task_id] = state


@router.get("/{task_id}", response_model=TaskResponse)
async def get_task_status(request: Request, task_id: str):
    """Get task status"""
    state = _tasks.get(task_id)
    if not state:
        raise HTTPException(status_code=404, detail="Task not found")
    
    latest_screenshot = state.context.get("latest_screenshot")
    if not latest_screenshot and state.actions:
        for act in reversed(state.actions):
            if act.get("data") and isinstance(act["data"], dict) and act["data"].get("screenshot"):
                latest_screenshot = act["data"]["screenshot"]
                break
            elif isinstance(act.get("data"), dict) and act.get("data", {}).get("screenshot"):
                latest_screenshot = act["data"]["screenshot"]
                break

    return TaskResponse(
        task_id=state.task_id,
        status=state.status.value,
        created_at=state.created_at,
        completed_at=state.completed_at,
        success=state.success,
        result=state.result,
        message=state.final_message,
        question=getattr(state, "agent_question", None),
        screenshot=latest_screenshot,
        actions=state.actions,
    )


@router.get("/{task_id}/summary")
async def get_task_summary(request: Request, task_id: str):
    """Get detailed task execution summary"""
    state = _tasks.get(task_id)
    if not state:
        raise HTTPException(status_code=404, detail="Task not found")
    
    return {
        "task_id": state.task_id,
        "status": state.status.value,
        "steps": state.current_step,
        "actions": len(state.actions),
        "errors": len(state.error_history),
        "success": state.success,
        "duration": (state.completed_at or __import__('time').time()) - state.created_at,
        "summary": state.get_execution_summary(),
        "question": getattr(state, "agent_question", None),
    }


@router.post("/{task_id}/respond")
async def respond_to_agent_question(request: Request, task_id: str, response_data: HumanFeedbackRequest):
    """Human-in-the-loop: Provide response to agent question"""
    state = _tasks.get(task_id)
    
    try:
        _pending_responses[task_id] = response_data.response
        if state:
            state.human_response = response_data.response
            state.agent_question = None
            if state.status.value == "waiting_for_input":
                state.status = type(state.status)("executing")
        logger.info(f"Human response recorded for task {task_id}: {response_data.response}")
        
        return {
            "status": "accepted",
            "message": "Response submitted to agent",
            "task_id": task_id
        }
    except Exception as e:
        logger.error(f"Error storing response: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{task_id}/response")
async def get_pending_response(request: Request, task_id: str):
    """Get human response for a task"""
    
    if task_id not in _pending_responses:
        return {"response": None, "available": False}
    
    response = _pending_responses.get(task_id)
    if response:
        del _pending_responses[task_id]  # Clear after retrieval
        return {"response": response, "available": True}
    
    return {"response": None, "available": False}
