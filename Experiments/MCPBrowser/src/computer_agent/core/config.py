"""
Configuration management for the Unified Computer Agent.
Loads settings from YAML files, environment variables, and sensible defaults.
"""

import os
from pathlib import Path
from typing import Any, Dict, Optional

from dotenv import load_dotenv
load_dotenv()

import yaml
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field



class AppSettings(BaseSettings):
    """Application settings"""
    name: str = "Unified Computer Agent"
    version: str = "0.1.0"
    environment: str = Field(default="development", pattern="development|staging|production")
    debug: bool = True
    log_level: str = Field(default="INFO", pattern="DEBUG|INFO|WARNING|ERROR|CRITICAL")

    model_config = SettingsConfigDict(env_prefix="APP_")


class APISettings(BaseSettings):
    """API settings"""
    host: str = "0.0.0.0"
    port: int = 8000
    workers: int = 1
    reload: bool = True
    title: str = "Computer Agent API"
    description: str = "Desktop and Browser Automation Agent"
    version: str = "0.1.0"

    model_config = SettingsConfigDict(env_prefix="API_")


class AgentSettings(BaseSettings):
    """Agent execution settings"""
    task_timeout_seconds: int = 300
    max_retries: int = 3
    retry_backoff_seconds: int = 2
    enable_verification: bool = True
    verification_timeout_seconds: int = 60
    session_ttl_seconds: int = 3600
    max_concurrent_sessions: int = 10
    enable_checkpointing: bool = True
    checkpoint_interval: int = 5
    enable_recovery: bool = True

    model_config = SettingsConfigDict(env_prefix="AGENT_")


class LLMSettings(BaseSettings):
    """LLM provider settings"""
    provider: str = Field(default="openrouter", pattern="gemini|openai_compatible|nvidia|groq|openrouter")
    model: str = "nvidia/nemotron-3.5-lightning:free"
    api_key: str = Field(default="", alias="GEMINI_API_KEY")
    openrouter_api_key: Optional[str] = Field(default=None, alias="OPENROUTER_API_KEY")
    openrouter_base_url: str = "https://openrouter.ai/api/v1"
    openrouter_model: str = "nvidia/nemotron-3.5-lightning:free"
    groq_api_key: Optional[str] = Field(default=None, alias="GROQ_API_KEY")
    groq_model: str = "openai/gpt-oss-20b"
    nvidia_api_key: Optional[str] = Field(default=None, alias="NVIDIA_API_KEY")
    nvidia_base_url: str = "https://integrate.api.nvidia.com/v1"
    nvidia_model: str = "meta/llama-3.2-11b-vision-instruct"
    gemini_api_key: str = Field(default="", alias="GEMINI_API_KEY")
    gemini_model: str = "gemini-2.5-flash"
    temperature: float = 0.3
    max_tokens: int = 4096
    fallback_provider: Optional[str] = "groq"

    model_config = SettingsConfigDict(env_prefix="LLM_", extra="allow")


class DatabaseSettings(BaseSettings):
    """Database settings"""
    type: str = Field(default="sqlite", pattern="sqlite|postgresql|sqlserver")
    url: str = "sqlite:///./data/agent.db"
    echo: bool = False
    pool_size: int = 5
    max_overflow: int = 10

    model_config = SettingsConfigDict(env_prefix="DATABASE_")


class RedisSettings(BaseSettings):
    """Redis settings"""
    enabled: bool = True
    host: str = "localhost"
    port: int = 6379
    db: int = 0
    password: Optional[str] = None
    socket_timeout: int = 5
    socket_connect_timeout: int = 5
    retry_on_timeout: bool = True
    health_check_interval: int = 30

    model_config = SettingsConfigDict(env_prefix="REDIS_")

    @property
    def url(self) -> str:
        """Generate Redis URL"""
        auth = f":{self.password}@" if self.password else ""
        return f"redis://{auth}{self.host}:{self.port}/{self.db}"


class MemorySettings(BaseSettings):
    """Memory system settings"""
    short_term_type: str = "redis"
    short_term_ttl_seconds: int = 3600
    long_term_type: str = "mem0"
    long_term_enabled: bool = False
    mem0_api_key: str = ""
    mem0_user_id: str = "default_user"

    model_config = SettingsConfigDict(env_prefix="MEMORY_")


class SecuritySettings(BaseSettings):
    """Security settings"""
    enable_auth: bool = False
    jwt_secret: str = ""
    jwt_algorithm: str = "HS256"
    enable_approval_gates: bool = True
    redact_sensitive_data: bool = True

    model_config = SettingsConfigDict(env_prefix="SECURITY_")


class BrowserSettings(BaseSettings):
    """Browser automation settings"""
    profile_dir: str = "./data/browser_profiles"
    cache_enabled: bool = True
    headless: bool = False
    slow_mo: int = 0
    navigation_timeout_ms: int = 30000
    action_timeout_ms: int = 10000

    model_config = SettingsConfigDict(env_prefix="BROWSER_")


class DesktopSettings(BaseSettings):
    """Desktop automation settings"""
    screenshot_dir: str = "./data/screenshots"
    enable_recording: bool = False

    model_config = SettingsConfigDict(env_prefix="DESKTOP_")


class ObservabilitySettings(BaseSettings):
    """Observability and monitoring settings"""
    tracing_enabled: bool = False
    tracing_provider: str = "jaeger"
    metrics_enabled: bool = True
    metrics_export_interval: int = 60
    audit_logging_enabled: bool = True
    audit_logging_file: str = "./logs/audit.log"
    audit_logging_retention_days: int = 30

    model_config = SettingsConfigDict(env_prefix="OBSERVABILITY_")


class Settings:
    """Main settings container that loads from YAML and environment"""

    def __init__(self, config_dir: Optional[Path] = None):
        self.config_dir = config_dir or Path(__file__).parent.parent.parent.parent / "config"
        
        # Load YAML config
        yaml_config = self._load_yaml_file("app.yaml") or {}
        
        # Extract sections from YAML and filter to only expected fields
        app_config = self._filter_config(yaml_config.get("app", {}), AppSettings)
        api_config = self._filter_config(yaml_config.get("api", {}), APISettings)
        agent_config = self._filter_config(yaml_config.get("agent", {}), AgentSettings)
        llm_config = self._filter_config(yaml_config.get("llm", {}), LLMSettings)
        database_config = self._filter_config(yaml_config.get("database", {}), DatabaseSettings)
        redis_config = self._filter_config(yaml_config.get("redis", {}), RedisSettings)
        memory_config = self._filter_config(yaml_config.get("memory", {}), MemorySettings)
        security_config = self._filter_config(yaml_config.get("security", {}), SecuritySettings)
        browser_config = self._filter_config(yaml_config.get("browser", {}), BrowserSettings)
        desktop_config = self._filter_config(yaml_config.get("desktop", {}), DesktopSettings)
        observability_config = self._filter_config(yaml_config.get("observability", {}), ObservabilitySettings)
        
        # Create settings with YAML values as defaults (environment can override)
        os.environ.setdefault("APP_DEBUG", str(app_config.get("debug", True)))
        os.environ.setdefault("LLM_MODEL", llm_config.get("model", "gemini-2.0-flash"))
        os.environ.setdefault("LLM_API_KEY", llm_config.get("api_key", ""))
        os.environ.setdefault("LLM_PROVIDER", llm_config.get("provider", "gemini"))
        os.environ.setdefault("API_PORT", str(api_config.get("port", 8000)))
        os.environ.setdefault("AGENT_TASK_TIMEOUT_SECONDS", str(agent_config.get("task_timeout_seconds", 300)))
        
        # Load from environment (which now has YAML values as defaults)
        self.app = AppSettings(**app_config)
        self.api = APISettings(**api_config)
        self.agent = AgentSettings(**agent_config)
        self.llm = LLMSettings(**llm_config)
        self.database = DatabaseSettings(**database_config)
        self.redis = RedisSettings(**redis_config)
        self.memory = MemorySettings(**memory_config)
        self.security = SecuritySettings(**security_config)
        self.browser = BrowserSettings(**browser_config)
        self.desktop = DesktopSettings(**desktop_config)
        self.observability = ObservabilitySettings(**observability_config)
        
        # Load policies and MCP server configs
        self.policies = self._load_yaml_file("policies.yaml") or {}
        self.mcp_servers_config = self._load_yaml_file("mcp_servers.yaml") or {}

    def _load_yaml_file(self, filename: str) -> Optional[Dict[str, Any]]:
        """Load a YAML configuration file"""
        filepath = self.config_dir / filename
        if not filepath.exists():
            return None
        
        try:
            with open(filepath, "r") as f:
                return yaml.safe_load(f) or {}
        except Exception as e:
            print(f"Error loading {filename}: {e}")
            return {}

    def _filter_config(self, config: Dict[str, Any], settings_class: type) -> Dict[str, Any]:
        """Filter config to only include fields defined in the settings class"""
        # Get the model fields from the Pydantic model
        try:
            fields = settings_class.model_fields.keys()
        except:
            return config
        
        # Filter to only include known fields
        filtered = {k: v for k, v in config.items() if k in fields}
        return filtered

    def get_mcp_servers(self) -> Dict[str, Dict[str, Any]]:
        """Get enabled MCP server configurations"""
        servers = self.mcp_servers_config.get("servers", {})
        return {
            name: config
            for name, config in servers.items()
            if config.get("enabled", False)
        }

    def get_policies(self, policy_type: str) -> Dict[str, Any]:
        """Get specific policy configuration"""
        return self.policies.get(policy_type, {})


# Global settings instance
_settings: Optional[Settings] = None


def get_settings(config_dir: Optional[Path] = None) -> Settings:
    """Get or create global settings instance"""
    global _settings
    if _settings is None:
        _settings = Settings(config_dir)
    return _settings


def reload_settings(config_dir: Optional[Path] = None) -> Settings:
    """Reload settings (useful for testing)"""
    global _settings
    _settings = Settings(config_dir)
    return _settings
