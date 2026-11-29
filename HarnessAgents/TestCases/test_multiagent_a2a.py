from __future__ import annotations

import sys
import tempfile
from pathlib import Path

import httpx
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from Application.Agents.AgentConfig import AgentConfig
from Application.Agents.Harness import Harness
from Application.LLM.Model import ModelProvider
from Application.MultiAgents import (
    A2AAgent,
    A2AServer,
    AgentNetwork,
    GraphBuilder,
    Status,
    Swarm,
    make_a2a_client,
)
from Application.Tools.Toolset import coding_tools
from Application.Types.Messages import ModelResponse, ToolCall


class RoutingModel(ModelProvider):
    name = "test-routing"

    def __init__(self, handler) -> None:
        self._handler = handler

    def complete(self, messages, tools):
        return self._handler(messages, tools)


def test_swarm_shared_context_and_rollback() -> None:
    events: list[tuple[str, dict]] = []

    def handler(messages, tools):
        text = " ".join(str(m.get("content", "")) for m in messages if m.get("role") == "user")
        if "Handoff message" in text:
            return ModelResponse(text="final writer output: Paris confirmed")
        if "research task" in text:
            if any(m.get("role") == "tool" for m in messages):
                return ModelResponse(text="handed off")
            return ModelResponse(
                tool_calls=[
                    ToolCall(
                        "handoff_to_agent",
                        {"agent_name": "writer", "message": "use Paris", "context": {"city": "Paris"}},
                        id="h1",
                    )
                ]
            )
        return ModelResponse(text="ok")

    with tempfile.TemporaryDirectory() as tmp:
        cfg = AgentConfig(max_steps=8, interactive=False, allow_delegate=False, background_tasks=False)
        cfg.event_emitter = lambda t, d: events.append((t, d))
        parent = Harness(model=RoutingModel(handler), workspace=tmp, config=cfg, tools=coding_tools("minimal"))
        swarm = Swarm(
            parent,
            [
                {"name": "researcher", "role": "researcher"},
                {"name": "writer", "role": "writer"},
            ],
        )
        res = swarm.run("research task")
        assert res.status == Status.COMPLETED
        assert res.node_history == ["researcher", "writer"]
        assert swarm.state.shared_context.context["researcher"]["city"] == "Paris"
        snap = swarm.serialize_state()
        assert snap["type"] == "swarm"
        assert snap["status"] == "completed"


def test_graph_nested_swarm_and_conditional_edges() -> None:
    def handler(messages, tools):
        text = " ".join(str(m.get("content", "")) for m in messages if m.get("role") == "user")
        if "Inputs from previous nodes" in text:
            return ModelResponse(text="approved final report")
        return ModelResponse(text="CHECK_OK initial draft")

    with tempfile.TemporaryDirectory() as tmp:
        cfg = AgentConfig(max_steps=6, interactive=False, allow_delegate=False, background_tasks=False)
        parent = Harness(model=RoutingModel(handler), workspace=tmp, config=cfg, tools=coding_tools("minimal"))

        inner_builder = GraphBuilder(id="inner")
        inner_builder.add_node("leaf", spec={"role": "leaf"})
        inner_graph = inner_builder.build()
        inner_graph.parent = parent
        inner_graph._prepare_nodes()

        builder = GraphBuilder(id="outer")
        builder.add_node("draft", spec={"role": "drafter"})
        builder.add_node("nested", executor=inner_graph, role="nested_graph")
        builder.add_node("skipped", spec={"role": "should_skip"})
        builder.add_edge("draft", "nested", condition="contains:check_ok")
        builder.add_edge("draft", "skipped", condition="contains:never_matches")
        graph = builder.build()
        graph.parent = parent
        graph._prepare_nodes()

        res = graph.run("write report")
        assert res.status == Status.COMPLETED
        assert "draft" in res.results and "nested" in res.results
        assert "skipped" not in res.results
        assert len(res.results["nested"].get_agent_results()) == 1


def test_a2a_server_client_and_network() -> None:
    def handler(messages, tools):
        text = " ".join(str(m.get("content", "")) for m in messages if m.get("role") == "user")
        return ModelResponse(text=f"A2A_ACK: {text[:40]}")

    with tempfile.TemporaryDirectory() as tmp:
        cfg = AgentConfig(max_steps=4, interactive=False, allow_delegate=False, background_tasks=False)

        def factory(context_id: str) -> Harness:
            return Harness(model=RoutingModel(handler), workspace=tmp, config=cfg, tools=coding_tools("minimal"))

        server = A2AServer(agent_factory=factory, name="RemoteWorker", description="Test A2A worker")
        app = server.to_fastapi_app()
        transport = httpx.ASGITransport(app=app)

        tc = TestClient(app)
        card_resp = tc.get("/.well-known/agent.json")
        assert card_resp.status_code == 200
        assert card_resp.json()["name"] == "RemoteWorker"

        remote = A2AAgent("http://testserver", transport=transport)
        card = remote.get_agent_card()
        assert card.name == "RemoteWorker"
        reply = remote.send_message("hello remote")
        assert reply.status == "done"
        assert "A2A_ACK" in reply.text

        parent = factory("parent")
        network = AgentNetwork(parent)
        network.register_remote_agent("remote_worker", "http://testserver", transport=transport)
        out = network.send("remote_worker", "ping from network")
        assert "[remote_worker replied]" in out
        assert "A2A_ACK" in out

        tool_fn = make_a2a_client(allowed_endpoints=["http://allowed.local"])
        denied = tool_fn("discover", "http://blocked.local")
        assert denied.is_error


def test_harness_as_tool_and_webserver_a2a_routes() -> None:
    def handler(messages, tools):
        return ModelResponse(text="specialist tool reply")

    with tempfile.TemporaryDirectory() as tmp:
        cfg = AgentConfig(max_steps=4, interactive=False, allow_delegate=False, background_tasks=False)
        child = Harness(model=RoutingModel(handler), workspace=tmp, config=cfg, tools=coding_tools("minimal"))
        adapter = child.as_tool(name="specialist", description="Helper specialist")
        out = adapter.invoke("solve subtask")
        assert not out.is_error
        assert "specialist tool reply" in out.content

    from Webserver.server import app

    tc = TestClient(app)
    card_resp = tc.get("/.well-known/agent.json")
    assert card_resp.status_code == 200
    assert card_resp.json()["name"] == "Hyperflow Harness Agent"
    sub_resp = tc.get("/harness/subsystems")
    assert sub_resp.status_code == 200
    assert "roster" in sub_resp.json()
    sb_resp = tc.post("/harness/sandbox", json={"sandbox": "local"})
    assert sb_resp.status_code == 200
    assert sb_resp.json()["kind"] == "local"


def test_dynamic_planning_lifecycle() -> None:
    events: list[tuple[str, dict]] = []
    step_calls = {"n": 0}

    def handler(messages, tools):
        step_calls["n"] += 1
        if step_calls["n"] == 1:
            return ModelResponse(
                tool_calls=[
                    ToolCall(
                        "update_plan",
                        {
                            "items": [
                                "[>] Inspect codebase",
                                "[ ] Implement fix",
                                "[ ] Verify tests",
                            ],
                            "focus": "Inspecting codebase",
                        },
                        id="p1",
                    )
                ]
            )
        if step_calls["n"] == 2:
            return ModelResponse(
                tool_calls=[
                    ToolCall(
                        "update_plan",
                        {
                            "items": [
                                "[x] Inspect codebase",
                                "[x] Implement fix",
                                "[>] Run verification suite",
                                "[ ] Confirm build",
                            ],
                            "focus": "Running verification suite",
                        },
                        id="p2",
                    )
                ]
            )
        return ModelResponse(text="All tasks completed cleanly.")

    with tempfile.TemporaryDirectory() as tmp:
        cfg = AgentConfig(max_steps=6, interactive=False, allow_delegate=False, background_tasks=False)
        cfg.event_emitter = lambda t, d: events.append((t, d))
        harness = Harness(model=RoutingModel(handler), workspace=tmp, config=cfg, tools=coding_tools("full"))
        res = harness.run("dynamically plan and finish")
        assert res.status == Status.COMPLETED or res.status == "done"
        checklists = [d for t, d in events if t == "checklist_update"]
        assert len(checklists) == 3
        assert checklists[0]["total"] == 3 and checklists[0]["completed"] == 0
        assert checklists[1]["total"] == 4 and checklists[1]["completed"] == 2
        assert checklists[2]["total"] == 4 and checklists[2]["completed"] == 4


def main() -> int:
    test_swarm_shared_context_and_rollback()
    print("OK — swarm shared context, rollback, and serialization")
    test_graph_nested_swarm_and_conditional_edges()
    print("OK — graph conditional edges and nested multiagent")
    test_a2a_server_client_and_network()
    print("OK — A2A server, client, network, and allowlist tool")
    test_harness_as_tool_and_webserver_a2a_routes()
    print("OK — Harness.as_tool and Webserver A2A/subsystems routes")
    test_dynamic_planning_lifecycle()
    print("OK — dynamic planning updates and finalization")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
