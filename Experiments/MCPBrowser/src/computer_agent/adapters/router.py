"""
Capability Router: Routes tasks to appropriate runtimes based on capabilities.
Intelligent selection of which tool to use (Playwright, UFO, Windows-MCP, etc.)
"""

import logging
from typing import Dict, List, Optional, Tuple
from .base import RuntimeCategory, ActionRequest, ActionResult, RuntimeAdapter
from .registry import RuntimeRegistry, get_runtime_registry

logger = logging.getLogger(__name__)


class CapabilityMatcher:
    """Matches required capabilities to available runtimes"""
    
    def __init__(self, registry: RuntimeRegistry = None):
        self.registry = registry or get_runtime_registry()
    
    def find_runtimes_for_capabilities(
        self,
        required_capabilities: List[str],
        preferred_category: RuntimeCategory = None,
        supported_os: str = None,
    ) -> List[Tuple[str, int]]:
        """
        Find runtimes that support required capabilities.
        Returns list of (runtime_id, match_score) sorted by score.
        """
        candidates = []
        
        for runtime_id, runtime_meta in self.registry.runtimes.items():
            if not runtime_meta.enabled:
                continue
            
            if supported_os and supported_os not in runtime_meta.supported_os:
                continue
            
            # Count matching capabilities
            matched_capabilities = sum(
                1 for cap in required_capabilities
                if cap in runtime_meta.capabilities
            )
            
            if matched_capabilities == 0:
                continue
            
            # Calculate match score
            match_score = matched_capabilities
            
            # Boost score if category matches
            if preferred_category and runtime_meta.category == preferred_category:
                match_score *= 2
            
            # Boost score by priority (lower priority = higher score)
            match_score = match_score * (10 - runtime_meta.priority)
            
            candidates.append((runtime_id, match_score))
        
        # Sort by score (highest first)
        candidates.sort(key=lambda x: x[1], reverse=True)
        return candidates
    
    def find_best_runtime(
        self,
        required_capabilities: List[str],
        preferred_category: RuntimeCategory = None,
        supported_os: str = None,
    ) -> Optional[str]:
        """Find single best runtime for required capabilities"""
        candidates = self.find_runtimes_for_capabilities(
            required_capabilities,
            preferred_category,
            supported_os,
        )
        
        if candidates:
            best_runtime_id, score = candidates[0]
            logger.info(f"Selected runtime: {best_runtime_id} (score: {score})")
            return best_runtime_id
        
        logger.warning(f"No runtime found for capabilities: {required_capabilities}")
        return None
    
    def get_fallback_runtimes(
        self,
        required_capabilities: List[str],
        preferred_category: RuntimeCategory = None,
        supported_os: str = None,
    ) -> List[str]:
        """Get list of fallback runtimes in priority order"""
        candidates = self.find_runtimes_for_capabilities(
            required_capabilities,
            preferred_category,
            supported_os,
        )
        return [runtime_id for runtime_id, _ in candidates]


class AdaptiveRouter:
    """
    Routes actions to appropriate adapters with intelligent selection,
    fallback handling, and error recovery.
    """
    
    def __init__(self, registry: RuntimeRegistry = None):
        self.registry = registry or get_runtime_registry()
        self.matcher = CapabilityMatcher(registry)
        self.adapters: Dict[str, RuntimeAdapter] = {}
        self.session_to_adapter: Dict[str, str] = {}  # Map sessions to adapters
    
    def register_adapter(self, runtime_id: str, adapter: RuntimeAdapter):
        """Register an adapter for a runtime"""
        self.adapters[runtime_id] = adapter
        self.registry.register_adapter(runtime_id, adapter)
        if runtime_id not in self.registry.runtimes:
            from .registry import RuntimeMetadata
            category = getattr(adapter, "category", RuntimeCategory.BROWSER)
            caps = ["browser", "navigate", "search", "click", "type", "extract", "inspect", "screenshot", "dom_snapshot", "scroll"]
            if category == RuntimeCategory.DESKTOP or runtime_id == "desktop_mcp":
                category = RuntimeCategory.DESKTOP
                caps = [
                    "desktop", "click", "desktop_click", "type", "desktop_type",
                    "open_folder", "file_explorer", "search_files", "find_files",
                    "open_file", "open_pdf", "open_all_pdfs", "hotkey", "press_key",
                    "run_command", "screenshot", "window_control"
                ]
            self.registry.runtimes[runtime_id] = RuntimeMetadata(
                runtime_id=runtime_id,
                display_name=runtime_id.replace("_", " ").title(),
                description=f"Active runtime adapter {runtime_id}",
                category=category,
                url="https://github.com",
                install_command="",
                supported_os=["windows", "linux", "macos"],
                requires_node=False,
                requires_python=True,
                requires_docker=False,
                capabilities=caps,
                session_mode="local",
                integration_type="MCP",
                requires_auth=False,
                license="Apache-2.0",
                enabled=True,
                priority=1,
            )
        logger.info(f"Adapter registered: {runtime_id}")
    
    def get_adapter(self, runtime_id: str) -> Optional[RuntimeAdapter]:
        """Get an adapter"""
        return self.adapters.get(runtime_id)
    
    async def route_action(
        self,
        action_request: ActionRequest,
        required_capabilities: List[str],
        preferred_category: RuntimeCategory = None,
        supported_os: str = None,
        allow_fallback: bool = True,
    ) -> ActionResult:
        """
        Route an action to the best available adapter.
        Includes fallback handling if primary adapter fails.
        """
        # If desktop category requested and desktop_mcp exists, route directly
        if preferred_category == RuntimeCategory.DESKTOP and "desktop_mcp" in self.adapters:
            best_runtime = "desktop_mcp"
        elif preferred_category == RuntimeCategory.BROWSER:
            if "open_browser_use" in self.adapters:
                best_runtime = "open_browser_use"
            elif "hermes_browser" in self.adapters:
                best_runtime = "hermes_browser"
            elif "playwright_mcp" in self.adapters:
                best_runtime = "playwright_mcp"
            else:
                best_runtime = self.matcher.find_best_runtime(
                    required_capabilities,
                    preferred_category,
                    supported_os,
                )
        else:
            best_runtime = self.matcher.find_best_runtime(
                required_capabilities,
                preferred_category,
                supported_os,
            )
        
        if not best_runtime and self.adapters:
            if preferred_category == RuntimeCategory.DESKTOP and "desktop_mcp" in self.adapters:
                best_runtime = "desktop_mcp"
            elif "open_browser_use" in self.adapters:
                best_runtime = "open_browser_use"
            elif "hermes_browser" in self.adapters:
                best_runtime = "hermes_browser"
            elif "playwright_mcp" in self.adapters:
                best_runtime = "playwright_mcp"
            else:
                best_runtime = next(iter(self.adapters.keys()))
        
        if not best_runtime:
            return ActionResult(
                success=False,
                runtime_id="unknown",
                category=RuntimeCategory.PLANNER,
                observation_type=None,
                data={},
                error=f"No runtime available for capabilities: {required_capabilities}",
            )
        
        # Try best runtime
        adapter = self.get_adapter(best_runtime)
        if adapter:
            try:
                result = await adapter.execute(action_request)
                
                if result.success:
                    # Map session to this adapter for future use
                    self.session_to_adapter[action_request.session_id] = best_runtime
                    return result
                
                # If failed but not connection error, return failure
                if "connection" not in (result.error or "").lower():
                    return result
            except Exception as e:
                logger.error(f"Error executing action on {best_runtime}: {e}")
        
        # Try fallback runtimes if enabled
        if allow_fallback:
            fallback_runtimes = self.matcher.get_fallback_runtimes(
                required_capabilities,
                preferred_category,
                supported_os,
            )
            
            for fallback_id in fallback_runtimes[1:]:  # Skip best since we already tried it
                fallback_adapter = self.get_adapter(fallback_id)
                if not fallback_adapter:
                    continue
                
                logger.info(f"Trying fallback runtime: {fallback_id}")
                try:
                    result = await fallback_adapter.execute(action_request)
                    if result.success:
                        self.session_to_adapter[action_request.session_id] = fallback_id
                        return result
                except Exception as e:
                    logger.error(f"Fallback runtime {fallback_id} failed: {e}")
                    continue
        
        return ActionResult(
            success=False,
            runtime_id=best_runtime,
            category=RuntimeCategory.PLANNER,
            observation_type=None,
            data={},
            error="All available runtimes failed to execute action",
        )
    
    async def route_observe(
        self,
        session_id: str,
        required_capabilities: List[str] = None,
        preferred_category: RuntimeCategory = None,
    ) -> Dict:
        """Route an observation request (get current state)"""
        # Use cached adapter if available
        if session_id in self.session_to_adapter:
            adapter = self.get_adapter(self.session_to_adapter[session_id])
            if adapter:
                try:
                    return await adapter.observe(session_id)
                except Exception as e:
                    logger.error(f"Observation failed on cached adapter: {e}")
        
        # Find any available adapter
        required_capabilities = required_capabilities or ["observe"]
        best_runtime = self.matcher.find_best_runtime(
            required_capabilities,
            preferred_category,
        )
        
        if best_runtime:
            adapter = self.get_adapter(best_runtime)
            if adapter:
                return await adapter.observe(session_id)
        
        return {"error": "No adapter available for observation"}
    
    async def route_verify(
        self,
        session_id: str,
        condition: Dict,
        required_capabilities: List[str] = None,
    ) -> bool:
        """Route a verification request (assert condition)"""
        required_capabilities = required_capabilities or ["verify"]
        
        # Use cached adapter if available
        if session_id in self.session_to_adapter:
            adapter = self.get_adapter(self.session_to_adapter[session_id])
            if adapter:
                return await adapter.verify(session_id, condition)
        
        # Try best runtime
        best_runtime = self.matcher.find_best_runtime(required_capabilities)
        if best_runtime:
            adapter = self.get_adapter(best_runtime)
            if adapter:
                return await adapter.verify(session_id, condition)
        
        return False
    
    def get_session_adapter(self, session_id: str) -> Optional[RuntimeAdapter]:
        """Get the adapter handling a session"""
        runtime_id = self.session_to_adapter.get(session_id)
        if runtime_id:
            return self.get_adapter(runtime_id)
        return None
    
    def get_routing_info(self) -> Dict:
        """Get routing information and statistics"""
        return {
            "registered_adapters": len(self.adapters),
            "active_sessions": len(self.session_to_adapter),
            "available_capabilities": self._collect_all_capabilities(),
            "runtime_distribution": self._get_runtime_distribution(),
        }
    
    def _collect_all_capabilities(self) -> List[str]:
        """Collect all unique capabilities from enabled runtimes"""
        capabilities = set()
        for runtime_meta in self.registry.list_runtimes():
            capabilities.update(runtime_meta.capabilities)
        return sorted(list(capabilities))
    
    def _get_runtime_distribution(self) -> Dict[str, int]:
        """Get count of sessions per runtime"""
        distribution = {}
        for session_id, runtime_id in self.session_to_adapter.items():
            distribution[runtime_id] = distribution.get(runtime_id, 0) + 1
        return distribution
