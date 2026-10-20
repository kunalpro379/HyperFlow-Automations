"""
FastAPI middleware for logging and request handling.
"""

import logging
import time
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

logger = logging.getLogger(__name__)


class LoggingMiddleware(BaseHTTPMiddleware):
    """Log all HTTP requests and responses"""

    async def dispatch(self, request: Request, call_next) -> Response:
        """Process request and response"""
        start_time = time.time()
        
        # Log request
        logger.debug(f"{request.method} {request.url.path}")
        
        try:
            response = await call_next(request)
            duration = time.time() - start_time
            
            # Log response
            logger.debug(
                f"{request.method} {request.url.path} - {response.status_code} ({duration:.3f}s)"
            )
            
            return response
            
        except Exception as e:
            duration = time.time() - start_time
            logger.error(f"{request.method} {request.url.path} - ERROR ({duration:.3f}s): {e}")
            raise
