"""Smoke test: background tool tasks execute off-loop and deliver results.

Run from HarnessAgents root:  python TestCases/smoke_background.py
"""
from __future__ import annotations

import sys
import tempfile
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from Application.Agents.AgentConfig import AgentConfig
from Application.Agents.Harness import Harness
from Application.HITL.Permission import Risk
from Application.LLM.HuggingFaceModel import ScriptedModel
from Application.Tools.BaseTool import ToolOutput
from Application.Tools.Toolset import coding_tools
from Application.Types.Messages import ModelResponse, ToolCall


def slow_task() -> str:
    """Sleep briefly, then report."""
    time.sleep(1.5)
    return "slow task finished"


def main() -> int:
    tools = coding_tools("minimal")
    tools.register(slow_task, name="slow_task", risk=Risk.READ)

    replies = [
        # step 1: dispatch slow_task in the background
        ModelResponse(tool_calls=[
            ToolCall("slow_task", {"_background_execution": True}, id="c1")]),
        # step 2: model tries to finish while task still running -> harness waits & delivers
        ModelResponse(text="I dispatched the task, waiting for it."),
        # step 3: final answer after seeing the delivered result
        ModelResponse(text="The background task reported: slow task finished"),
    ]
    model = ScriptedModel(replies)

    with tempfile.TemporaryDirectory() as tmp:
        harness = Harness(
            model=model,
            workspace=tmp,
            config=AgentConfig(max_steps=10, interactive=False,
                               background_wait_timeout=30.0),
            tools=tools,
        )
        assert harness.background is not None, "background manager missing"

        # schema check: flag injected for agentic tools
        schemas = harness.background.transform_schemas(tools.schemas())
        slow_schema = next(s for s in schemas if s["function"]["name"] == "slow_task")
        assert "_background_execution" in slow_schema["function"]["parameters"]["properties"]

        t0 = time.time()
        result = harness.run("run the slow task in the background")
        elapsed = time.time() - t0

        assert result.status == "done", f"unexpected status {result.status}: {result.text}"
        assert elapsed >= 1.4, f"run finished too fast ({elapsed:.2f}s) — task was not awaited"

        tasks = harness.background.engine.list()
        assert len(tasks) == 1, f"expected 1 task, got {len(tasks)}"
        task = tasks[0]
        assert task.status == "completed", f"task status {task.status}"
        assert task.result == "slow task finished", f"bad result: {task.result!r}"
        assert task.delivered, "task result was not delivered"

        # history should contain a synthetic manage_background_task pair
        contents = [m.content for _, m in harness.history]
        assert any("slow task finished" in c for c in contents), "result not in history"
        names = [tc.name for _, m in harness.history for tc in m.tool_calls]
        assert "manage_background_task" in names, "synthetic manage call missing"

        # manage tool still works
        out = harness.background._manage_background_task("list")
        assert "slow_task" in out.content

    print(f"OK — background task completed and delivered in {elapsed:.2f}s")

    # --- scenario 2: nested background subagents (depth 2) ---
    # The child/grandchild Harnesses share the parent's model, so route
    # replies by which task text appears in the user messages.
    from Application.LLM.Model import ModelProvider

    class RoutingModel(ModelProvider):
        name = "routing"

        def __init__(self):
            self.parent_replies = [
                ModelResponse(tool_calls=[
                    ToolCall("background_agent",
                             {"task": "research the repo layout"}, id="c1")]),
                ModelResponse(text="dispatched a subagent."),
                ModelResponse(text="The subagent reported its findings."),
            ]
            self.child_replies = [
                # the subagent itself spawns a nested background agent
                ModelResponse(tool_calls=[
                    ToolCall("background_agent",
                             {"task": "count files in Application"}, id="c2")]),
                ModelResponse(text="child summary: grandchild found 500 files"),
            ]
            self.grandchild_replies = [
                ModelResponse(text="grandchild result: counted 500 files"),
            ]

        def complete(self, messages, tools):
            user_text = " ".join(
                str(m.get("content", "")) for m in messages
                if m.get("role") == "user")
            if "count files in Application" in user_text:
                pool = self.grandchild_replies
            elif "research the repo layout" in user_text:
                pool = self.child_replies
            else:
                pool = self.parent_replies
            if pool:
                return pool.pop(0)
            return ModelResponse(text="done")

    model2 = RoutingModel()
    with tempfile.TemporaryDirectory() as tmp:
        harness2 = Harness(
            model=model2,
            workspace=tmp,
            config=AgentConfig(max_steps=15, interactive=False,
                               background_wait_timeout=30.0),
            tools=coding_tools("minimal"),
        )
        result2 = harness2.run("spawn a background subagent")
        assert result2.status == "done", f"subagent run status {result2.status}"
        tasks2 = harness2.background.engine.list()
        assert len(tasks2) == 2, tasks2
        assert all(t.kind == "subagent" for t in tasks2), tasks2
        assert all(t.status == "completed" for t in tasks2), \
            [(t.name, t.status) for t in tasks2]
        # grandchild result reached the child, child result reached the parent
        assert any("500 files" in (t.result or "") for t in tasks2), \
            [t.result for t in tasks2]
        assert all(t.delivered for t in tasks2), \
            [(t.task_id, t.delivered) for t in tasks2]
    print("OK — nested background subagents completed and delivered")

    # --- scenario 3: swarm handoff ---
    class SwarmModel(ModelProvider):
        name = "swarm-routing"

        def __init__(self):
            self.parent_replies = [
                ModelResponse(tool_calls=[
                    ToolCall("run_swarm", {
                        "agents": [
                            {"name": "researcher", "role": "gathers facts"},
                            {"name": "writer", "role": "writes the answer"},
                        ],
                        "task": "answer the capital of France",
                    }, id="c1")]),
                ModelResponse(text="swarm finished."),
            ]
            self.researcher_replies = [
                ModelResponse(tool_calls=[
                    ToolCall("handoff_to_agent", {
                        "agent_name": "writer",
                        "message": "facts gathered: Paris",
                        "context": {"capital": "Paris"},
                    }, id="c2")]),
                ModelResponse(text="researcher done"),
            ]
            self.writer_replies = [
                ModelResponse(text="The capital of France is Paris."),
            ]

        def complete(self, messages, tools):
            user_text = " ".join(
                str(m.get("content", "")) for m in messages
                if m.get("role") == "user")
            if "Handoff message" in user_text or "facts gathered" in user_text:
                pool = self.writer_replies
            elif "answer the capital of France" in user_text:
                pool = self.researcher_replies
            else:
                pool = self.parent_replies
            if pool:
                return pool.pop(0)
            return ModelResponse(text="done")

    events = []
    with tempfile.TemporaryDirectory() as tmp:
        cfg = AgentConfig(max_steps=12, interactive=False,
                          background_wait_timeout=30.0)
        cfg.event_emitter = lambda t, d: events.append((t, d))
        harness3 = Harness(
            model=SwarmModel(),
            workspace=tmp,
            config=cfg,
            tools=coding_tools("minimal"),
        )
        result3 = harness3.run("run a swarm to answer a question")
        assert result3.status == "done", f"swarm run status {result3.status}"
        kinds = [d.get("kind") for t, d in events
                 if t == "multiagent_event" and d.get("orchestrator") == "swarm"]
        assert "handoff" in kinds, f"no handoff event: {kinds}"
        assert "node_stop" in kinds and "result" in kinds, kinds
        contents = [m.content for _, m in harness3.history]
        assert any("capital of France is Paris" in c for c in contents), \
            "swarm result not delivered to parent"
    print("OK — swarm handoff completed and reported")

    # --- scenario 4: agent graph with dependency edge ---
    class GraphModel(ModelProvider):
        name = "graph-routing"

        def __init__(self):
            self.parent_replies = [
                ModelResponse(tool_calls=[
                    ToolCall("run_agent_graph", {
                        "nodes": [
                            {"id": "researcher", "role": "finds facts",
                             "task": "find the capital of France"},
                            {"id": "writer", "role": "writes summary",
                             "task": "summarize the findings"},
                        ],
                        "edges": [{"from": "researcher", "to": "writer"}],
                        "task": "report the capital of France",
                    }, id="c1")]),
                ModelResponse(text="graph finished."),
            ]
            self.researcher_replies = [
                ModelResponse(text="fact: Paris is the capital"),
            ]
            self.writer_replies = [
                ModelResponse(text="summary: Paris is the capital of France"),
            ]

        def complete(self, messages, tools):
            user_text = " ".join(
                str(m.get("content", "")) for m in messages
                if m.get("role") == "user")
            if "Inputs from previous nodes" in user_text or "From researcher" in user_text:
                pool = self.writer_replies
            elif "find the capital of France" in user_text:
                pool = self.researcher_replies
            else:
                pool = self.parent_replies
            if pool:
                return pool.pop(0)
            return ModelResponse(text="done")

    events4 = []
    with tempfile.TemporaryDirectory() as tmp:
        cfg4 = AgentConfig(max_steps=12, interactive=False,
                           background_wait_timeout=30.0)
        cfg4.event_emitter = lambda t, d: events4.append((t, d))
        harness4 = Harness(
            model=GraphModel(),
            workspace=tmp,
            config=cfg4,
            tools=coding_tools("minimal"),
        )
        result4 = harness4.run("run an agent graph")
        assert result4.status == "done", f"graph run status {result4.status}"
        gkinds = [d.get("kind") for t, d in events4
                  if t == "multiagent_event" and d.get("orchestrator") == "graph"]
        assert gkinds.count("node_start") == 2, gkinds
        assert "result" in gkinds, gkinds
        contents4 = [m.content for _, m in harness4.history]
        assert any("Paris is the capital" in c for c in contents4), \
            "graph result not delivered to parent"
    print("OK — agent graph executed nodes in order")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
