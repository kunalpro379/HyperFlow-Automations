from __future__ import annotations

import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from Application.Agents.AgentConfig import AgentConfig
from Application.Agents.Harness import Harness
from Application.LLM.HuggingFaceModel import ScriptedModel
from Application.Memory.AgentMemory import AgentMemory
from Application.Memory.Integration.MemoryBuilder import MemoryContextBuilder
from Application.Memory.Records.Episode import Episode
from Application.Memory.Writing.Writer import MemoryEvent


def check(name: str, cond: bool) -> None:
    print(f"{'PASS' if cond else 'FAIL'}  {name}")
    if not cond:
        raise SystemExit(f"smoke test failed: {name}")


def exercise_memory() -> AgentMemory:
    mem = AgentMemory()
    d1, _ = mem.observe(MemoryEvent("the port for api is 8080", "user", 1.0))
    check("fact event stored", d1.store)
    mem.observe(MemoryEvent("just for today the window is 2pm", "user", 1.1))
    check("session note kept out of facts", len(mem.facts.active()) == 1)

    for entity, task in (("api", "deploy api"), ("web", "deploy web")):
        t = 2.0
        mem.record_step(Episode(f"deploy {entity}", f"deploy {entity}",
                                "MigrationError: schema mismatch", -1.0, t, task, 1, entity))
        mem.record_step(Episode(f"deploy {entity}", f"migrate {entity}",
                                f"migrate {entity}: ok", 0.0, t + 0.001, task, 1, entity))
        mem.record_step(Episode(f"deploy {entity}", f"deploy {entity}",
                                f"deployed {entity}: healthy", 1.0, t + 0.002, task, 1, entity))
        mem.end_task(task)
    procs = mem.end_session()
    check("recovery consolidated into a procedure", len(procs) == 1)
    check("session notes cleared", mem.session_notes == [])

    hits = mem.retrieve("deploy api MigrationError", now=3.0, k=5)
    check("retrieve returns memories", len(hits) > 0)
    packed = mem.build_context("instructions", "deploy api", now=3.0, budget=2000,
                               recent_events=["step 1"], k=5)
    check("build_context renders", "Relevant memory" in packed.render())
    return mem


def exercise_harness(tmp: Path) -> None:
    store = tmp / "agentmem.json"
    replies = [
        '<tool_call>\n{"name":"recall","arguments":{"query":"port"}}\n</tool_call>',
        "Done, I checked memory.",
    ]
    config = AgentConfig(max_steps=10, context_budget=12000, preset="minimal",
                         memory=True, memory_path=str(store))
    h1 = Harness(model=ScriptedModel(replies), workspace=tmp, config=config)
    check("builder swapped", isinstance(h1.builder, MemoryContextBuilder))
    result = h1.run("remember that the api port is 9090 and check memory")
    check("run finished", result.status == "done")
    check("store persisted", store.exists())
    mem = h1.memory_bridge.memory
    check("episodes recorded", len(mem.episodes) > 0)
    check("user message became a memory", len(mem.retriever.items) > 0)

    replies2 = ["Noted."]
    h2 = Harness(model=ScriptedModel(replies2), workspace=tmp, config=config)
    h2.run("what port does the api use")
    system = h2.builder and h2.model.calls[0][0][0]["content"]
    check("memory injected into second run", "Relevant memory" in system)
    check("persisted memory reloaded", len(h2.memory_bridge.memory.retriever.items) > 0)


def main() -> int:
    mem = exercise_memory()
    with tempfile.TemporaryDirectory() as td:
        exercise_harness(Path(td))
    print("all smoke tests passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
