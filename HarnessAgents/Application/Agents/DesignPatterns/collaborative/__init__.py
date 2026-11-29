from __future__ import annotations

from Application.Agents.DesignPatterns.collaborative.chaining import ChainPipeline
from Application.Agents.DesignPatterns.collaborative.debate import DebatePanel
from Application.Agents.DesignPatterns.collaborative.orchestrator_workers import OrchestratorWorkers
from Application.Agents.DesignPatterns.collaborative.parallelization import ParallelRunner
from Application.Agents.DesignPatterns.collaborative.routing import IntentRouter

__all__ = [
    "ChainPipeline",
    "IntentRouter",
    "OrchestratorWorkers",
    "ParallelRunner",
    "DebatePanel",
]
