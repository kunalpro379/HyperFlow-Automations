"""Session management endpoints"""

import logging
from typing import List

from fastapi import APIRouter, Request, HTTPException
from ..schemas import SessionRequest, SessionResponse

logger = logging.getLogger(__name__)

router = APIRouter()


@router.post("/create", response_model=SessionResponse)
async def create_session(request: Request, session_req: SessionRequest):
    """Create a new session"""
    agent = request.app.state.agent
    
    try:
        session = await agent.session_manager.create_session(
            user_id=session_req.user_id,
            session_type=session_req.session_type,
            context=session_req.context,
        )
        
        return SessionResponse(
            session_id=session.session_id,
            user_id=session.user_id,
            session_type=session.session_type,
            created_at=session.created_at,
            is_active=session.is_active,
        )
        
    except Exception as e:
        logger.error(f"Session creation failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{session_id}", response_model=SessionResponse)
async def get_session(request: Request, session_id: str):
    """Get session info"""
    agent = request.app.state.agent
    
    try:
        session = await agent.session_manager.get_session(session_id)
        return SessionResponse(
            session_id=session.session_id,
            user_id=session.user_id,
            session_type=session.session_type,
            created_at=session.created_at,
            is_active=session.is_active,
        )
    except Exception as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.delete("/{session_id}")
async def close_session(request: Request, session_id: str):
    """Close a session"""
    agent = request.app.state.agent
    
    try:
        await agent.session_manager.close_session(session_id)
        return {"status": "closed"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/")
async def list_sessions(request: Request, user_id: str = None, active_only: bool = False) -> List[SessionResponse]:
    """List sessions"""
    agent = request.app.state.agent
    
    sessions = await agent.session_manager.list_sessions(user_id, active_only)
    return [
        SessionResponse(
            session_id=s.session_id,
            user_id=s.user_id,
            session_type=s.session_type,
            created_at=s.created_at,
            is_active=s.is_active,
        )
        for s in sessions
    ]
