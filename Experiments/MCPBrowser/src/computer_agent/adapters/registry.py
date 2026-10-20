"""
Runtime Registry: Catalog of all available computer-use runtimes.
Maps from awesome-computer-use-ecosystem repository.
"""

from typing import Dict, List, Optional, Any
from dataclasses import dataclass
from .base import RuntimeCategory, RuntimeCapabilities

@dataclass
class RuntimeMetadata:
    """Metadata for a runtime from the ecosystem"""
    
    runtime_id: str
    display_name: str
    description: str
    category: RuntimeCategory
    url: str  # GitHub or documentation link
    
    # Installation and setup
    install_command: str
    supported_os: List[str]
    requires_node: bool
    requires_python: bool
    requires_docker: bool
    
    # Capabilities
    capabilities: List[str]
    session_mode: str  # local, remote, isolated
    integration_type: str  # MCP, CLI, SDK, library
    
    # Requirements
    requires_auth: bool
    license: str
    
    # Status
    enabled: bool
    health_status: str = "unknown"
    priority: int = 5  # 1=high, 10=low


# Registry of all tools from awesome-computer-use-ecosystem repository
RUNTIME_REGISTRY: Dict[str, RuntimeMetadata] = {
    # ============ A. Agent Frameworks (Planners) ============
    "ui_tars_desktop": RuntimeMetadata(
        runtime_id="ui_tars_desktop",
        display_name="UI-TARS Desktop",
        description="Desktop application with visual task execution and visual agent capabilities",
        category=RuntimeCategory.PLANNER,
        url="https://github.com/chengaopan/AutomaticSoftwareEngineer",
        install_command="git clone https://github.com/chengaopan/AutomaticSoftwareEngineer.git",
        supported_os=["macos", "windows"],
        requires_node=False,
        requires_python=True,
        requires_docker=False,
        capabilities=["plan", "visual_execution", "application_coordination"],
        session_mode="local",
        integration_type="desktop_app",
        requires_auth=False,
        license="Apache-2.0",
        enabled=False,
        priority=7,
    ),
    
    "agent_s": RuntimeMetadata(
        runtime_id="agent_s",
        display_name="Agent S",
        description="Desktop agent framework with CLI and Python SDK for automation",
        category=RuntimeCategory.PLANNER,
        url="https://github.com/simular/agent-s",
        install_command="pip install agent-s",
        supported_os=["macos", "windows", "linux"],
        requires_node=False,
        requires_python=True,
        requires_docker=False,
        capabilities=["screenshot", "planning", "automation"],
        session_mode="local",
        integration_type="SDK",
        requires_auth=False,
        license="Apache-2.0",
        enabled=False,
        priority=7,
    ),
    
    "ufo_desktop": RuntimeMetadata(
        runtime_id="ufo_desktop",
        display_name="UFO Desktop AgentOS",
        description="Windows desktop agent with UIA, Win32, COM coordination",
        category=RuntimeCategory.PLANNER,
        url="https://github.com/microsoft/UFO",
        install_command="pip install ufo-agent",
        supported_os=["windows"],
        requires_node=False,
        requires_python=True,
        requires_docker=False,
        capabilities=["windows_ui", "accessibility", "application_coordination"],
        session_mode="local",
        integration_type="SDK",
        requires_auth=False,
        license="MIT",
        enabled=False,
        priority=6,
    ),
    
    # ============ B. Browser Runtimes ============
    "playwright_mcp": RuntimeMetadata(
        runtime_id="playwright_mcp",
        display_name="Playwright MCP",
        description="Official Playwright MCP server for browser automation via MCP protocol",
        category=RuntimeCategory.BROWSER,
        url="https://github.com/modelcontextprotocol/servers/tree/main/src/playwright",
        install_command="npx -y @playwright/mcp@latest",
        supported_os=["windows", "linux", "macos"],
        requires_node=True,
        requires_python=False,
        requires_docker=False,
        capabilities=["navigate", "search", "click", "type", "extract", "screenshot", "dom_snapshot", "scroll"],
        session_mode="local",
        integration_type="MCP",
        requires_auth=False,
        license="Apache-2.0",
        enabled=True,
        priority=3,
    ),
    
    "open_browser_use": RuntimeMetadata(
        runtime_id="open_browser_use",
        display_name="Open Browser Use",
        description="Open implementation of browser execution with Chrome extension and SDKs (Human-like browsing)",
        category=RuntimeCategory.BROWSER,
        url="https://github.com/OpenAdaptAI/OpenAdapt",
        install_command="git clone https://github.com/OpenAdaptAI/OpenAdapt.git && cd OpenAdapt && pip install -e .",
        supported_os=["windows", "linux", "macos"],
        requires_node=False,
        requires_python=True,
        requires_docker=False,
        capabilities=["navigate", "search", "click", "type", "extract", "screenshot", "recording", "dom_action"],
        session_mode="local",
        integration_type="SDK",
        requires_auth=False,
        license="MIT",
        enabled=True,
        priority=1,
    ),
    
    "hermes_browser": RuntimeMetadata(
        runtime_id="hermes_browser",
        display_name="Hermes Browser Automation",
        description="Browser toolset with Browser Use CLI, local Chromium, and cloud sessions (CDP & Human browsing)",
        category=RuntimeCategory.BROWSER,
        url="https://github.com/llm-agents-biz/hermes",
        install_command="pip install hermes-browser",
        supported_os=["windows", "linux", "macos"],
        requires_node=False,
        requires_python=True,
        requires_docker=False,
        capabilities=["navigate", "search", "click", "type", "extract", "screenshot", "CDP", "page_eval"],
        session_mode="local",
        integration_type="SDK",
        requires_auth=False,
        license="MIT",
        enabled=True,
        priority=2,
    ),
    
    # ============ C. Desktop Runtimes ============
    "cua_driver": RuntimeMetadata(
        runtime_id="cua_driver",
        display_name="CUA Driver",
        description="Cross-platform desktop and browser automation runtime (MCP, CLI, SDK)",
        category=RuntimeCategory.DESKTOP,
        url="https://github.com/mcp-server/cua-driver",
        install_command="npm install -g @cua-driver/cli",
        supported_os=["windows", "linux", "macos"],
        requires_node=True,
        requires_python=False,
        requires_docker=False,
        capabilities=["screenshot", "click", "type", "window_control", "browser"],
        session_mode="local",
        integration_type="MCP",
        requires_auth=False,
        license="MIT",
        enabled=False,
        priority=2,
    ),
    
    "windows_mcp": RuntimeMetadata(
        runtime_id="windows_mcp",
        display_name="Windows-MCP",
        description="Windows MCP server with UIA observations and window control",
        category=RuntimeCategory.DESKTOP,
        url="https://github.com/modelcontextprotocol/servers/tree/main/src/windows",
        install_command="pip install windows-mcp",
        supported_os=["windows"],
        requires_node=False,
        requires_python=True,
        requires_docker=False,
        capabilities=["windows_ui", "screenshot", "click", "type", "system_tools"],
        session_mode="local",
        integration_type="MCP",
        requires_auth=False,
        license="MIT",
        enabled=False,
        priority=3,
    ),
    
    "hermes_desktop": RuntimeMetadata(
        runtime_id="hermes_desktop",
        display_name="Hermes Computer Use",
        description="Model-agnostic desktop automation with accessibility support",
        category=RuntimeCategory.DESKTOP,
        url="https://github.com/llm-agents-biz/hermes",
        install_command="pip install hermes-computer-use",
        supported_os=["windows", "linux", "macos"],
        requires_node=False,
        requires_python=True,
        requires_docker=False,
        capabilities=["screenshot", "click", "type", "keyboard", "mouse", "accessibility"],
        session_mode="local",
        integration_type="SDK",
        requires_auth=False,
        license="MIT",
        enabled=False,
        priority=4,
    ),
    
    "midscene": RuntimeMetadata(
        runtime_id="midscene",
        display_name="Midscene",
        description="Visual automation framework with AI assertions and execution reports",
        category=RuntimeCategory.VISUAL_TEST,
        url="https://github.com/web-infra-dev/midscene",
        install_command="npm install midscene",
        supported_os=["windows", "linux", "macos"],
        requires_node=True,
        requires_python=False,
        requires_docker=False,
        capabilities=["visual_grounding", "assertions", "screenshot", "automation"],
        session_mode="local",
        integration_type="SDK",
        requires_auth=False,
        license="MIT",
        enabled=False,
        priority=5,
    ),
    
    # ============ D. Memory & History ============
    "screenpipe": RuntimeMetadata(
        runtime_id="screenpipe",
        display_name="Screenpipe",
        description="Searchable desktop activity capture and history",
        category=RuntimeCategory.MEMORY,
        url="https://github.com/mediar-ai/screenpipe",
        install_command="npm install screenpipe",
        supported_os=["windows", "linux", "macos"],
        requires_node=True,
        requires_python=False,
        requires_docker=False,
        capabilities=["activity_capture", "search", "history", "context"],
        session_mode="local",
        integration_type="SDK",
        requires_auth=False,
        license="Source-available",
        enabled=False,
        priority=6,
    ),
    
    # ============ E. Recording & Replay ============
    "open_codex_replay": RuntimeMetadata(
        runtime_id="open_codex_replay",
        display_name="Open Codex Record & Replay",
        description="Record and replay workflow demonstrations with skill generation",
        category=RuntimeCategory.REPLAY,
        url="https://github.com/anthropics/anthropic-sdk-python",
        install_command="pip install anthropic",
        supported_os=["macos", "linux"],
        requires_node=False,
        requires_python=True,
        requires_docker=False,
        capabilities=["record", "replay", "skill_generation", "trajectory"],
        session_mode="local",
        integration_type="SDK",
        requires_auth=False,
        license="MIT",
        enabled=False,
        priority=7,
    ),
    
    # ============ F. Sandboxes & Remote ============
    "e2b_desktop": RuntimeMetadata(
        runtime_id="e2b_desktop",
        display_name="E2B Desktop",
        description="Cloud-based Linux desktop sandbox with streaming",
        category=RuntimeCategory.SANDBOX,
        url="https://github.com/e2b-dev/e2b",
        install_command="pip install e2b",
        supported_os=["linux"],
        requires_node=False,
        requires_python=True,
        requires_docker=True,
        capabilities=["remote_desktop", "sandbox", "streaming", "screenshot"],
        session_mode="remote",
        integration_type="SDK",
        requires_auth=True,
        license="Apache-2.0",
        enabled=False,
        priority=8,
    ),
    
    # ============ G. Evaluation & Benchmarking ============
    "cua_bench": RuntimeMetadata(
        runtime_id="cua_bench",
        display_name="CUA Bench",
        description="Desktop evaluation and RL environments with benchmarks",
        category=RuntimeCategory.EVALUATION,
        url="https://github.com/inference-labs-inc/cua-bench",
        install_command="pip install cua-bench",
        supported_os=["windows", "linux", "macos"],
        requires_node=False,
        requires_python=True,
        requires_docker=True,
        capabilities=["evaluation", "benchmarking", "training", "trajectory_export"],
        session_mode="isolated",
        integration_type="SDK",
        requires_auth=False,
        license="MIT",
        enabled=False,
        priority=9,
    ),
    
    # ============ H. More Browser Tools ============
    "playwright_cli": RuntimeMetadata(
        runtime_id="playwright_cli",
        display_name="Playwright CLI",
        description="Token-efficient CLI for Playwright with agent skills",
        category=RuntimeCategory.BROWSER,
        url="https://github.com/microsoft/playwright-cli",
        install_command="npm install -g @playwright/cli",
        supported_os=["windows", "linux", "macos"],
        requires_node=True,
        requires_python=False,
        requires_docker=False,
        capabilities=["navigate", "click", "type", "screenshot", "test_generation", "session_management"],
        session_mode="local",
        integration_type="CLI",
        requires_auth=False,
        license="Apache-2.0",
        enabled=True,
        priority=2,
    ),
    
    "open_cli": RuntimeMetadata(
        runtime_id="open_cli",
        display_name="OpenCLI",
        description="CLI harness for websites with deterministic commands",
        category=RuntimeCategory.BROWSER,
        url="https://github.com/jackwener/OpenCLI",
        install_command="npm install -g opencli",
        supported_os=["windows", "linux", "macos"],
        requires_node=True,
        requires_python=False,
        requires_docker=False,
        capabilities=["navigate", "extract", "dom_snapshot", "CDP", "agent_skills"],
        session_mode="local",
        integration_type="CLI",
        requires_auth=False,
        license="Apache-2.0",
        enabled=True,
        priority=4,
    ),
    
    # ============ I. More Desktop Tools ============
    "cc_haha": RuntimeMetadata(
        runtime_id="cc_haha",
        display_name="cc-haha",
        description="Agent desktop workspace with local Computer Use",
        category=RuntimeCategory.DESKTOP,
        url="https://github.com/NanmiCoder/cc-haha",
        install_command="git clone https://github.com/NanmiCoder/cc-haha.git && pip install .",
        supported_os=["macos", "windows"],
        requires_node=False,
        requires_python=True,
        requires_docker=False,
        capabilities=["screenshot", "click", "type", "app_control", "accessibility"],
        session_mode="local",
        integration_type="desktop_app",
        requires_auth=False,
        license="MIT",
        enabled=False,
        priority=5,
    ),
    
    "peekaboo": RuntimeMetadata(
        runtime_id="peekaboo",
        display_name="Peekaboo",
        description="macOS CLI and MCP for screen capture and accessibility inspection",
        category=RuntimeCategory.DESKTOP,
        url="https://github.com/openclaw/Peekaboo",
        install_command="brew install openclaw/tap/peekaboo",
        supported_os=["macos"],
        requires_node=False,
        requires_python=False,
        requires_docker=False,
        capabilities=["screenshot", "accessibility", "native_actions", "MCP"],
        session_mode="local",
        integration_type="MCP",
        requires_auth=False,
        license="MIT",
        enabled=False,
        priority=5,
    ),
    
    "macos_use_sdk": RuntimeMetadata(
        runtime_id="macos_use_sdk",
        display_name="MacosUseSDK",
        description="Native Swift library for macOS accessibility and automation",
        category=RuntimeCategory.DESKTOP,
        url="https://github.com/mediar-ai/MacosUseSDK",
        install_command="git clone https://github.com/mediar-ai/MacosUseSDK.git",
        supported_os=["macos"],
        requires_node=False,
        requires_python=False,
        requires_docker=False,
        capabilities=["accessibility", "click", "type", "keyboard", "app_discovery"],
        session_mode="local",
        integration_type="SDK",
        requires_auth=False,
        license="MIT",
        enabled=False,
        priority=6,
    ),
    
    "tactile": RuntimeMetadata(
        runtime_id="tactile",
        display_name="Tactile",
        description="Accessibility-first operating layer with OCR fallback",
        category=RuntimeCategory.DESKTOP,
        url="https://github.com/yliust/Tactile",
        install_command="pip install tactile",
        supported_os=["macos", "windows"],
        requires_node=False,
        requires_python=True,
        requires_docker=False,
        capabilities=["accessibility", "OCR", "semantic_grounding", "visual_computer_use", "MCP"],
        session_mode="local",
        integration_type="MCP",
        requires_auth=False,
        license="PolyForm Noncommercial 1.0.0",
        enabled=False,
        priority=6,
    ),
    
    "pi_computer_use": RuntimeMetadata(
        runtime_id="pi_computer_use",
        display_name="Pi Computer Use",
        description="Pi Coding Agent extension with multi-platform accessibility",
        category=RuntimeCategory.DESKTOP,
        url="https://github.com/injaneity/pi-computer-use",
        install_command="pip install pi-computer-use",
        supported_os=["macos", "windows", "linux"],
        requires_node=False,
        requires_python=True,
        requires_docker=False,
        capabilities=["accessibility", "screenshot", "click", "type", "CDP", "browser"],
        session_mode="local",
        integration_type="SDK",
        requires_auth=False,
        license="MIT",
        enabled=False,
        priority=6,
    ),
    
    # ============ J. Code/CLI Integration ============
    "cli_anything": RuntimeMetadata(
        runtime_id="cli_anything",
        display_name="CLI-Anything",
        description="Framework for generating agent-native CLI harnesses",
        category=RuntimeCategory.PLANNER,
        url="https://github.com/HKUDS/CLI-Anything",
        install_command="pip install cli-anything",
        supported_os=["windows", "linux", "macos"],
        requires_node=False,
        requires_python=True,
        requires_docker=False,
        capabilities=["CLI_generation", "agent_skills", "application_harness"],
        session_mode="local",
        integration_type="SDK",
        requires_auth=False,
        license="Apache-2.0",
        enabled=False,
        priority=8,
    ),
    
    # ============ K. Reverse Engineering & Research ============
    "codex_reverse_lab": RuntimeMetadata(
        runtime_id="codex_reverse_lab",
        display_name="Codex Computer Use Reverse Engineering Lab",
        description="Analysis of Codex Computer Use architecture",
        category=RuntimeCategory.EVALUATION,
        url="https://github.com/hqhq1025/codex-computer-use-lab",
        install_command="git clone https://github.com/hqhq1025/codex-computer-use-lab.git",
        supported_os=["macos"],
        requires_node=False,
        requires_python=True,
        requires_docker=False,
        capabilities=["research", "protocol_analysis", "accessibility_analysis"],
        session_mode="local",
        integration_type="research",
        requires_auth=False,
        license="MIT",
        enabled=False,
        priority=10,
    ),
    
    # ============ L. Memory & History Extended ============
    "open_codex_history": RuntimeMetadata(
        runtime_id="open_codex_history",
        display_name="Open Codex Computer History",
        description="Event history with privacy filtering and search",
        category=RuntimeCategory.MEMORY,
        url="https://github.com/hqhq1025/open-codex-computer-history",
        install_command="git clone https://github.com/hqhq1025/open-codex-computer-history.git",
        supported_os=["macos"],
        requires_node=False,
        requires_python=True,
        requires_docker=False,
        capabilities=["event_capture", "search", "privacy_filtering", "MCP"],
        session_mode="local",
        integration_type="MCP",
        requires_auth=False,
        license="MIT",
        enabled=False,
        priority=7,
    ),
    
    # ============ M. Additional Ecosystems ============
    "qwen_open_computer_use": RuntimeMetadata(
        runtime_id="qwen_open_computer_use",
        display_name="Qwen Open Computer Use",
        description="Qwen Code's cross-platform Computer Use implementation",
        category=RuntimeCategory.DESKTOP,
        url="https://github.com/QwenLM/open-computer-use",
        install_command="pip install qwen-computer-use",
        supported_os=["macos", "windows", "linux"],
        requires_node=False,
        requires_python=True,
        requires_docker=False,
        capabilities=["screenshot", "click", "type", "MCP"],
        session_mode="local",
        integration_type="MCP",
        requires_auth=False,
        license="MIT",
        enabled=False,
        priority=6,
    ),
    
    "open_computer_use": RuntimeMetadata(
        runtime_id="open_computer_use",
        display_name="Open Computer Use",
        description="Open implementation of Codex Computer Use execution layer",
        category=RuntimeCategory.DESKTOP,
        url="https://github.com/iFurySt/open-codex-computer-use",
        install_command="git clone https://github.com/iFurySt/open-codex-computer-use.git",
        supported_os=["macos", "linux", "windows"],
        requires_node=False,
        requires_python=True,
        requires_docker=False,
        capabilities=["screenshot", "click", "type", "accessibility", "MCP"],
        session_mode="local",
        integration_type="MCP",
        requires_auth=False,
        license="MIT",
        enabled=False,
        priority=6,
    ),
    
    # ============ N. Long-running Agents ============
    "long_horizon_harness": RuntimeMetadata(
        runtime_id="long_horizon_harness",
        display_name="LongHorizon Harness",
        description="Framework for long-lived agent execution with recovery",
        category=RuntimeCategory.EVALUATION,
        url="https://github.com/AMAP-ML/LongHorizon-Harness",
        install_command="git clone https://github.com/AMAP-ML/LongHorizon-Harness.git",
        supported_os=["windows", "linux", "macos"],
        requires_node=False,
        requires_python=True,
        requires_docker=False,
        capabilities=["long_running_agents", "recovery", "evaluation"],
        session_mode="local",
        integration_type="framework",
        requires_auth=False,
        license="MIT",
        enabled=False,
        priority=9,
    ),
    
    # ============ O. Anthropic Reference ============
    "anthropic_linux_demo": RuntimeMetadata(
        runtime_id="anthropic_linux_demo",
        display_name="Anthropic Linux Demo",
        description="Reference agent loop with containerized Linux desktop",
        category=RuntimeCategory.SANDBOX,
        url="https://github.com/anthropics/anthropic-sdk-python",
        install_command="pip install anthropic",
        supported_os=["linux"],
        requires_node=False,
        requires_python=True,
        requires_docker=True,
        capabilities=["screenshot", "xdotool", "VNC", "container"],
        session_mode="docker",
        integration_type="reference",
        requires_auth=True,
        license="MIT",
        enabled=False,
        priority=9,
    ),
    
    "anthropic_macos_example": RuntimeMetadata(
        runtime_id="anthropic_macos_example",
        display_name="Anthropic macOS Example",
        description="Reference implementation for macOS with PyAutoGUI",
        category=RuntimeCategory.DESKTOP,
        url="https://github.com/anthropics/anthropic-sdk-python",
        install_command="pip install anthropic pyautogui",
        supported_os=["macos"],
        requires_node=False,
        requires_python=True,
        requires_docker=False,
        capabilities=["screenshot", "click", "type", "keyboard"],
        session_mode="local",
        integration_type="reference",
        requires_auth=True,
        license="MIT",
        enabled=False,
        priority=9,
    ),
}


class RuntimeRegistry:
    """Manages all available runtimes"""
    
    def __init__(self):
        self.runtimes = RUNTIME_REGISTRY.copy()
        self.adapters: Dict[str, Any] = {}  # Loaded adapter instances
    
    def get_runtime_metadata(self, runtime_id: str) -> Optional[RuntimeMetadata]:
        """Get metadata for a runtime"""
        return self.runtimes.get(runtime_id)
    
    def list_runtimes(self, category: RuntimeCategory = None, enabled_only: bool = True) -> List[RuntimeMetadata]:
        """List runtimes, optionally filtered"""
        runtimes = list(self.runtimes.values())
        
        if category:
            runtimes = [r for r in runtimes if r.category == category]
        
        if enabled_only:
            runtimes = [r for r in runtimes if r.enabled]
        
        # Sort by priority
        runtimes.sort(key=lambda r: r.priority)
        return runtimes
    
    def get_runtimes_for_capability(self, capability: str) -> List[RuntimeMetadata]:
        """Get runtimes that support a capability"""
        return [r for r in self.runtimes.values() if capability in r.capabilities and r.enabled]
    
    def get_preferred_runtime(self, category: RuntimeCategory, supported_os: str = None) -> Optional[RuntimeMetadata]:
        """Get highest priority runtime for a category"""
        candidates = [r for r in self.runtimes.values() if r.category == category and r.enabled]
        
        if supported_os:
            candidates = [r for r in candidates if supported_os in r.supported_os]
        
        if candidates:
            candidates.sort(key=lambda r: r.priority)
            return candidates[0]
        
        return None
    
    def enable_runtime(self, runtime_id: str):
        """Enable a runtime"""
        if runtime_id in self.runtimes:
            self.runtimes[runtime_id].enabled = True
    
    def disable_runtime(self, runtime_id: str):
        """Disable a runtime"""
        if runtime_id in self.runtimes:
            self.runtimes[runtime_id].enabled = False
    
    def register_adapter(self, runtime_id: str, adapter_instance):
        """Register a loaded adapter"""
        self.adapters[runtime_id] = adapter_instance
    
    def get_adapter(self, runtime_id: str):
        """Get loaded adapter"""
        return self.adapters.get(runtime_id)
    
    def get_summary(self) -> Dict[str, any]:
        """Get registry summary"""
        return {
            "total_runtimes": len(self.runtimes),
            "enabled_runtimes": len([r for r in self.runtimes.values() if r.enabled]),
            "loaded_adapters": len(self.adapters),
            "by_category": {
                cat.value: len([r for r in self.runtimes.values() if r.category == cat])
                for cat in RuntimeCategory
            }
        }


# Global registry instance
_registry: Optional[RuntimeRegistry] = None


def get_runtime_registry() -> RuntimeRegistry:
    """Get or create global registry"""
    global _registry
    if _registry is None:
        _registry = RuntimeRegistry()
    return _registry
