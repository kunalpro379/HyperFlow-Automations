<!-- SPDX-License-Identifier: CC-BY-SA-4.0 -->
<!-- Prose: CC BY-SA 4.0 (see LICENSE). Code samples: MIT (see LICENSE-CODE). -->

# A Catalog of Design Patterns for AI Agent Systems

**Format adapted from** Gamma, Helm, Johnson & Vlissides, *Design Patterns: Elements of Reusable Object-Oriented Software* (1994)
**Primary sources** M. Albada, *Building Applications with AI Agents: Designing and Implementing Multiagent Systems* (O'Reilly, 2025) · Anthropic, *Building Effective Agents* (2024) · A. Ng, *Agentic Design Patterns* (The Batch, 2024) · LangChain, *Multi-agent guide* & *The Art of Loop Engineering* (2026) · arXiv literature on multi-agent topologies
**Code** LangGraph / LangChain 1.x where the pattern maps onto a framework primitive; plain Python with minimal mocks otherwise

---

## Foreword: how to read this catalog

The GoF rests on three conventions, kept here as they are, plus a fourth specific to agentic systems:

1. **A pattern is a named problem/solution pair**, not a technology. "ReAct" is a pattern; LangGraph is a framework that implements it. The name is the main contribution: it creates a shared vocabulary.
2. **Classification runs on two axes**: *purpose* (what the pattern does) and *scope* (at what level it applies). The GoF crossed `creational / structural / behavioral` with `class / object`.
3. **Every pattern is described through a fixed set of sections**, which makes patterns comparable to one another.
4. **A pattern describes the harness, not the model**. A raw model is not an agent. It becomes one when a surrounding structure gives it state, tool execution, feedback loops and enforceable constraints. That structure - instructions, tools, sandboxes, orchestration, guardrails, observability - is the harness, and it belongs to the team, not to the model provider. The 26 patterns that follow are tested ways of building it.

**How much does the harness actually decide?**

Same model, different harness: a coding agent moved from outside the Top 30 to the Top 5 of Terminal Bench 2.0 with no model change at all. A separate study raised an agent's score on the same benchmark by 13.7 points by tuning only the system prompt, the tools and the middleware around a fixed model.

Operational corollary: most agent failures, examined honestly, are configuration defects rather than model defects. That is the premise this catalog rests on.

### Transposing the axes

| GoF axis | Agentic transposition | Rationale |
|---|---|---|
| Purpose: **Creational** | **Cognitive**: how the agent produces a decision | What gets "instantiated" in an agent is not an object but a plan or an action. |
| Purpose: **Structural** | **Structural**: how context, tools and memory are composed | Assembling heterogeneous resources behind a single interface: the kinship with Adapter/Facade/Proxy is direct. |
| Purpose: **Behavioral** | **Collaborative**: how several agents divide the work | The behavior of an agentic system is distributed; that is where it becomes a protocol. |
| None | **Operational**: how the system stays reliable and improves | An agent is a non-deterministic system running in production; reliability is a design problem, not an ops problem. |
| Scope: **Class** (static) | **Intra-agent**: resolved inside a single loop | Fixed when the harness is designed. |
| Scope: **Object** (dynamic) | **Inter-agent**: resolved by composition at runtime | Recomposable dynamically. |

### Sections of each pattern entry

`Intent` · `Also Known As` · `Motivation` · `Applicability` · `Structure` · `Participants` · `Consequences (+ / −)` · `Implementation` · `Sample Code` · `Known Uses` · `Related Patterns`

---

## 1. Classification grid

|  | **Cognitive** | **Structural** | **Collaborative** | **Operational** |
|---|---|---|---|---|
| **Intra-agent** | A1 Reflex Agent · A2 ReAct · A3 Planner-Executor · A5 Reflection | B1 Augmented LLM · B2 Tool-Skill · B3 Tool Selection · B4 Code-Action · B5 Context Engineering · B6 Tiered Memory | none | D2 Guardrails · D3 Human Checkpoint · D5 Durable Execution |
| **Inter-agent** | A4 Query Decomposition · A6 Tree Search | B5 (variant: per-subagent context isolation) | C1 Chaining · C2 Routing · C3 Parallelization · C4 Orchestrator-Workers · C5 Blackboard & Swarm · C6 Debate & Actor-Critic | D1 Verification Loop · D4 Event-Driven · D6 Improvement Loop |

---

## 2. Synoptic table of the 26 patterns

| # | Pattern | Also known as | Intent (one sentence) | Scope | Dominant consequence | Primary source |
|---|---|---|---|---|---|---|
| **A1** | **Reflex Agent** | Rule-Based Responder, Zero-Shot Handler | Answer through a direct condition → action mapping, with no loop and no state. | Intra | Minimal latency and cost; no adaptation whatsoever. | Albada, ch. 1 |
| **A2** | **ReAct** | Reasoning + Acting, agent loop, tool loop | Interleave reasoning, tool calls and observations until the task is complete. | Intra | Root pattern of every agent; iteration count unbounded a priori. | Yao et al. 2022; Albada ch. 1; LangChain loop 1 |
| **A3** | **Planner-Executor** | Plan-and-Execute, Plan-then-Act | Separate producing an explicit plan from executing it step by step. | Intra | Auditable, interruptible plan; rigid in the face of surprises. | Albada, ch. 1 & 5 |
| **A4** | **Query Decomposition** | Task Splitting, agentic Map-Reduce | Break a composite request into independent sub-questions, then recompose. | Inter | Natural parallelization; risk of incoherence at recomposition. | Albada, ch. 1 & 5 |
| **A5** | **Reflection** | Self-Critique, Generator-Critic, Self-Refine | Have the model critique and revise its own output before delivery. | Intra | Measurable quality gain; 2× to 4× cost and risk of sterile looping. | Ng (The Batch); Albada ch. 1 |
| **A6** | **Tree Search over Plans** | Tree of Thoughts, Deep Research, Best-of-N | Explore several solution branches, evaluate them, keep only the best. | Inter | Better coverage of open problems; combinatorial cost explosion. | Yao et al. 2023; Albada (Deep Research Agents) |
| **B1** | **Augmented LLM** | Model + Tools + Retrieval + Memory | Give a single model retrieval, tools and memory before any orchestration. | Intra | The building block to try first; sufficient in most cases. | Anthropic, *Building Effective Agents* |
| **B2** | **Tool-Skill** | Tool, Skill, Function, Plug-in, MCP server | Wrap an external capability behind a declarative contract the model can read. | Intra | Decouples capability from reasoning; the description becomes a bug surface. | Albada, ch. 4 |
| **B3** | **Semantic & Hierarchical Tool Selection** | Tool RAG, Progressive Disclosure | Show the model only the relevant tools, retrieved by similarity or by tree. | Intra | Scales past ~30 tools; introduces a fallible retrieval link. | Albada, ch. 4 & 5 |
| **B4** | **Code-Action** | CodeAct, Code as Action, Sandbox Executor | Express the action as sandboxed code rather than a structured JSON call. | Intra | Maximum expressiveness and composition; maximum security surface too. | Wang et al. 2024; Albada (tool execution) |
| **B5** | **Context Engineering** | Compaction, Offloading, Sub-agent Isolation | Treat the context window as a managed resource: compact, offload, isolate. | Intra / Inter | Makes long tasks feasible; every compaction is controlled information loss. | Albada, ch. 5 & 6; Anthropic |
| **B6** | **Tiered Memory** | Working / Episodic / Semantic Memory, RAG, GraphRAG, Note-Taking | Stratify memory by lifetime and retrieval mode. | Intra | Continuity across sessions; each tier adds a retrieval failure mode. | Albada, ch. 6 |
| **B7** | **Bounded Agent Context** | Agent bounded context, agent perimeter, blast-radius boundary | Delimit what an agent may reach, so coupling and blast radius stay contained. | Inter | Contains failure and clarifies ownership; boundaries are discovered, not designed. | Gancarz (InfoQ #125); DDD |
| **C1** | **Sequential Chaining** | Prompt Chaining, Chain, Pipeline, Waterfall | Chain calls where each output feeds the next, with gates in between. | Inter | Maximum predictability and debuggability; cumulative latency, no adaptivity. | Anthropic; Albada (chains) |
| **C2** | **Routing** | Dispatch, Triage, Handoff, Intent Classification | Classify the input, then delegate it to the right specialized handler. | Inter | Separates concerns; a misclassification propagates silently. | Anthropic; LangChain (handoff) |
| **C3** | **Parallelization** | Sectioning, Voting, Fan-out/Fan-in, Self-Consistency | Run independent subtasks simultaneously (sectioning) or the same task N times (voting). | Inter | Cuts latency or raises confidence; multiplied cost, non-trivial aggregation. | Anthropic; Albada (parallel execution) |
| **C4** | **Orchestrator-Workers** | Supervisor, Manager-Worker, Hierarchical, Star | Let a central agent decompose dynamically, delegate and synthesize. | Inter | Handles genuinely unpredictable subtasks; the orchestrator is a bottleneck and single point of failure. | Anthropic; Albada (hierarchical coordination) |
| **C5** | **Blackboard & Swarm** | Mesh, Network, Group Chat, Peer-to-Peer | Have peer agents collaborate through a shared state, with no supervisor. | Inter | Resilience and emergence; observability and termination hard to guarantee. | AutoGen (group chat); OpenAI Swarm; MAS literature |
| **C6** | **Debate & Actor-Critic** | Multi-Agent Debate, Democratic, Adversarial Review | Set a producer against one or more challengers and converge by confrontation. | Inter | Catches errors self-review misses; expensive, risk of soft consensus. | Albada (democratic, actor-critic); Du et al. 2023 |
| **D1** | **Verification Loop** | Evaluator-Optimizer, Rubric Loop, LLM-as-Judge, Grader | Score the output against an explicit criterion and send it back for correction until it passes. | Inter | Converts cost into quality; useless if the criterion is unreliable. | Anthropic; LangChain loop 2 |
| **D2** | **Guardrails** | Input/Output Validation, Policy Layer, Least Privilege | Constrain deterministically what the agent may receive, produce and trigger. | Intra | The only barrier independent of the model; false positives and friction. | Albada (security & resilience) |
| **D3** | **Human Checkpoint** | Human-in-the-Loop, Approval Gate, Interrupt, Escalation | Pause execution for human judgment before any sensitive or irreversible action. | Intra | Makes high-stakes actions acceptable; breaks asynchrony and caps throughput. | LangChain (HITL as a first-class primitive); Albada (UX & trust) |
| **D4** | **Event-Driven Trigger** | Ambient Agent, Cron, Webhook, Background Agent | Have a system event, not a human invocation, start the agent. | Inter | Real scale-out of automation; demands idempotency and loop-breaking. | LangChain loop 3 |
| **D5** | **Durable Execution** | Checkpointing, Saga / Compensation, Circuit Breaker, Budget Cap | Make a long run resumable, bounded and compensable after failure. | Intra | Survives crashes and bounds cost; substantially complicates state. | Albada (reliability, monitoring); Temporal / LangGraph |
| **D6** | **Trace-Driven Improvement Loop** | Hill Climbing, Agentic Flywheel, Trace Mining, Reflexion | Mine production traces to rewrite prompts, tools and rubrics. | Inter | Automates improvement rather than only work; needs observability and volume. | LangChain loop 4; Albada ch. 7 (non-parametric learning, Reflexion) |
| **D7** | **Model Routing & Right-Sizing** | Intelligent model routing, model cascade, capability per dollar | Route each step to the cheapest model that still clears the quality bar. | Inter | Largest lever on operating cost; unmeasurable and dangerous without D1. | Google (SDLC); Ozdemir ch. 8–9; Ramgopal |

---

## 3. Vocabulary crosswalk

The same pattern carries a different name depending on the source. Correspondence table, to avoid false disagreements in architecture review.

| This catalog | Albada (O'Reilly) | Anthropic | Ng (The Batch) | LangChain / LangGraph |
|---|---|---|---|---|
| A2 ReAct | ReAct Agent | Autonomous agent loop | Tool Use | `create_agent` |
| A3 Planner-Executor | Planner-Executor Agent | none | Planning | Plan-and-Execute |
| A5 Reflection | Reflection Agent | none | Reflection | Reflection graph |
| A4 / A6 | Query-Decomposition, Deep Research | none | Planning | Deep Agents |
| C1 Chaining | Chains | Prompt Chaining | none | Sequential graph |
| C2 Routing | Tool selection / routing | Routing | none | Handoff |
| C3 Parallelization | Parallel execution | Parallelization (sectioning/voting) | none | Fan-out via `Send` |
| C4 Orchestrator-Workers | Hierarchical coordination | Orchestrator-Workers | Multi-Agent Collaboration | Supervisor |
| C5 Blackboard | Democratic / decentralized | none | Multi-Agent Collaboration | Network / Swarm |
| C6 Actor-Critic | Actor-Critic | none | none | none |
| D1 Verification | Evaluation & measurement | Evaluator-Optimizer | Reflection (external variant) | `after_model` middleware, rubric grader |
| D3 Human Checkpoint | UX & trust | none | none | `interrupt()`, `HumanInTheLoopMiddleware` |
| D4 Event-Driven | Production deployment | none | none | Deployment (cron/webhooks), Fleet channels |
| D6 Improvement | Non-parametric learning, Reflexion | none | none | LangSmith Engine |

---

### Crosswalk with the 2026 sources

The three sources analysed for this revision use their own vocabulary. Same table, same purpose: avoid false disagreements in architecture review.

| This catalog | Google (SDLC / Harness) | InfoQ eMag #125 | Ozdemir (Building Agentic AI) |
|---|---|---|---|
| **A2 ReAct** | Autonomous agent loop | Chain (generation 1) | ReAct agent, create_react_agent |
| **B2 / B3** | Agent Skills, progressive disclosure | Tool abstraction layer | Tool definition |
| **B4 Code-Action** | none | Code harness (generation 3) | none |
| **B5 Context Engineering** | Static vs dynamic context, six context types | Context engine, control plane, four-stage lifecycle | none |
| **B6 Tiered Memory** | Memory (one context type) | Tiered memory; context / memory / knowledge | Non-parametric memory, the notebook |
| **B7 Bounded Agent Context** | none | DDD bounded context | Microservice analogy |
| **C1 Chaining** | none | Chain | Workflow |
| **C4 Orchestrator-Workers** | none | Supervisor / sub-supervisors, graph (generation 2) | Multi-agent delegation |
| **D1 Verification Loop** | Tests + evals; output vs trajectory eval | Evaluation inside the execution loop | Rubrics, four metric families |
| **D2 Guardrails** | Deterministic hooks | Secured tool orchestration, data lifecycle governance, capability-scoped permissions | none |
| **D3 Human Checkpoint** | Conductor vs orchestrator | HITL at decision points | none |
| **D5 Durable Execution** | none | Bounded autonomy, deterministic fallback | none |
| **D6 Improvement Loop** | Factory model | Decision-quality observability | LangSmith, traceability |
| **D7 Model Routing** | Intelligent model routing, CapEx/OpEx | Capability per dollar | Fine-tuning, distillation, quantisation |
---

## 4. Conventions for the code samples

Every sample is minimal but structurally faithful: it shows the shape of the pattern, not a production harness. Two conventions keep the snippets short.

**Framework.** LangGraph / LangChain 1.x is used wherever the pattern maps onto a framework primitive (`StateGraph`, `create_agent`, `Send`, `interrupt`, checkpointers, middleware). Where a pattern is an engineering discipline rather than a primitive (Code-Action sandboxing, trace mining, event idempotency), the sample is plain Python with the smallest mock that makes the shape visible.

**Shared mock.** Samples that only need "a model that returns something" use this stub rather than a real API key. Anywhere a real model is meaningful, `init_chat_model("anthropic:claude-sonnet-5")` is shown instead.

```python
# mocks.py, shared by the samples below
#
# Model used wherever a real one is meaningful: anthropic:claude-sonnet-5
# Equivalent tier elsewhere (balanced intelligence / cost, not a benchmark claim):
#   OpenAI   openai:gpt-5.6-terra   <- the bare `gpt-5.6` alias routes to Sol, the top tier
#   Mistral  mistralai:mistral-large-latest
# The patterns are vendor-agnostic; only the identifier passed to init_chat_model changes.
from dataclasses import dataclass, field

@dataclass
class FakeModel:
    """Deterministic stand-in for a chat model. Replace with init_chat_model()."""
    scripted: list[str] = field(default_factory=list)
    calls: int = 0

    def invoke(self, prompt) -> str:
        self.calls += 1
        if self.scripted:
            return self.scripted[min(self.calls - 1, len(self.scripted) - 1)]
        return f"<answer to: {str(prompt)[:40]}>"

    def bind_tools(self, tools):        # mirrors the real interface
        self.tools = {t.name: t for t in tools}
        return self
```

---

## 5. The pattern entries

### Family A: cognitive patterns

---

#### A1 · Reflex Agent *(cognitive, intra-agent)*

**Intent.** Produce a response through a direct input → action mapping, with no state and no iteration.

**Also Known As.** Reflex Agent, Rule-Based Responder, Zero-Shot Handler.

**Motivation.** Most inbound requests to a service are trivial. Running them through a full agentic loop spends latency and budget for nothing, and adds variance where none is wanted.

**Applicability.** Use this pattern when: the input→action mapping is stable and enumerable; latency dominates; errors are cheap and recoverable; you want a baseline to compare against before investing in an agent.

**Structure**

```mermaid
flowchart LR
  E["Input"] --> R{"Rule or lightweight model"}
  R -->|"match"| A["Action"]
  R -.->|"low confidence: escape hatch"| ESC["Escalate to A2 or to a human"]
```

**Participants.** `Percept` (normalized input) · `Rule/Model` · `Action`.

**Consequences**
(+) Minimal cost and latency, deterministic and testable behavior.
(−) No adaptation, no memory, collapses as soon as input leaves the anticipated domain.

**Implementation.** Always pair it with an escape hatch: if classification confidence is low, escalate to A2. A reflex agent without an escape hatch is an anti-pattern.

**Sample Code.** plain Python; the pattern is a dispatch table, not a graph.

```python
from dataclasses import dataclass

@dataclass
class Decision:
    action: str
    confidence: float

RULES = {
    "refund":   lambda t: "start_refund",
    "tracking": lambda t: "lookup_shipment",
    "hours":    lambda t: "reply_opening_hours",
}

def classify(text: str) -> Decision:
    """Stand-in for a small classifier or a cheap model call."""
    for key in RULES:
        if key in text.lower():
            return Decision(action=RULES[key](text), confidence=0.93)
    return Decision(action="unknown", confidence=0.20)

CONFIDENCE_FLOOR = 0.75

def reflex_agent(text: str, escalate) -> str:
    d = classify(text)
    if d.confidence < CONFIDENCE_FLOOR:      # the escape hatch is mandatory
        return escalate(text)
    return d.action

print(reflex_agent("where is my tracking number", escalate=lambda t: "ESCALATED"))
# -> lookup_shipment
print(reflex_agent("my mug arrived in three pieces", escalate=lambda t: "ESCALATED"))
# -> ESCALATED
```

**Known Uses.** Tier-0 support auto-replies, moderation filters, email triage.

**Related Patterns.** C2 Routing (the reflex often *is* the router) · B1 Augmented LLM.

---

#### A2 · ReAct *(cognitive, intra-agent)*, **root pattern**

**Intent.** Alternate reasoning, tool calls and observation in a loop, until the task is judged complete.

**Also Known As.** Reasoning + Acting, agent loop, tool loop, Loop 1.

**Motivation.** A model alone reasons without acting; a tool alone acts without judging. The value comes from interleaving: the model decides, the tool produces an observation drawn from the real world, and the observation corrects the next decision. It is the one pattern in this catalog that all the others wrap or vary.

**Applicability.** Use this pattern when: the number of steps is not predictable up front; the information needed only becomes available along the way; the environment returns usable feedback.

**Structure**

```mermaid
flowchart LR
  T["Task"] --> M["Model: decide"]
  M -->|"tool call intent"| O["Tool: act"]
  O --> OB["Observation from the real world"]
  OB --> M
  M -->|"stop condition"| S["Output"]
  M -.->|"turn budget exhausted"| STOP["Explicit halt"]
```

*The inner `Model → Tool → Observation` cycle is the catalog's root structure: every other pattern wraps it, feeds it, or replaces it.*

**Participants.** `Model` (decider) · `Tool registry` · `Environment` (source of observations) · `Stop condition`.

**Collaborations.** The model emits a tool-call intent; the executor invokes the tool; the observation is fed back into context; the loop resumes. History grows every turn, hence the dependency on B5.

**Consequences**
(+) Maximum generality, in-flight adaptation, low implementation cost.
(−) Termination not guaranteed, cost unbounded a priori, linear context growth, errors that compound across turns.

**Implementation.** Three decisions shape everything: (a) the maximum turn budget and what happens when it is hit; (b) tool granularity, preferring few broad tools to many narrow ones; (c) the format of error observations, which must be model-readable and actionable, not a stack trace.

**Sample Code.** LangGraph; `create_agent` *is* this pattern.

```python
from langchain.agents import create_agent
from langchain_core.tools import tool

@tool
def search_docs(query: str) -> str:
    """Search the internal documentation index. Returns the top matching passage."""
    return f"[doc] closest match for {query!r}: see runbooks/{query.replace(' ', '-')}.md"

@tool
def open_pull_request(branch: str, title: str) -> str:
    """Open a pull request from `branch` with `title`. Returns the PR URL."""
    return f"https://git.internal/pr/4821 ({title})"

agent = create_agent(
    model="anthropic:claude-sonnet-5",
    tools=[search_docs, open_pull_request],
    system_prompt=(
        "You maintain internal documentation. Search before you write. "
        "Open exactly one pull request when the change is complete."
    ),
)

result = agent.invoke({"messages": [("user", "Document the new retry policy")]})
print(result["messages"][-1].content)
```

The equivalent written out as an explicit graph, worth knowing because every later pattern edits it:

```python
from typing import Annotated, TypedDict
from langgraph.graph import StateGraph, START, END
from langgraph.graph.message import add_messages
from langgraph.prebuilt import ToolNode

class State(TypedDict):
    messages: Annotated[list, add_messages]

model = init_chat_model("anthropic:claude-sonnet-5").bind_tools([search_docs])

def call_model(state: State):
    return {"messages": [model.invoke(state["messages"])]}

def should_continue(state: State) -> str:
    return "tools" if state["messages"][-1].tool_calls else END

builder = StateGraph(State)
builder.add_node("model", call_model)
builder.add_node("tools", ToolNode([search_docs]))
builder.add_edge(START, "model")
builder.add_conditional_edges("model", should_continue, {"tools": "tools", END: END})
builder.add_edge("tools", "model")          # <- the loop
graph = builder.compile()
```

**Known Uses.** Coding agents, research agents, tool-equipped support agents. *The Art of Loop Engineering* makes it loop 1, the one the other three stack on.

**Related Patterns.** B1 (supplies its capabilities) · D1 (wraps it for quality) · D5 (bounds its execution) · A3 (the alternative when the plan must be explicit).

---

#### A3 · Planner-Executor *(cognitive, intra-agent)*

**Intent.** Produce an explicit, complete plan first, then execute it step by step, revising it if needed.

**Also Known As.** Plan-and-Execute, Plan-then-Act, Planner-Executor.

**Motivation.** In ReAct the plan is implicit and scattered through history: it is neither auditable, interruptible, nor approvable. Making the plan explicit turns it into an artifact you can show a human before committing to anything, and lets you use an expensive model to plan and a cheap one to execute.

**Applicability.** Use this pattern when: the task is long and the steps largely predictable; human validation of the plan is required; you want to decouple planning and execution models; execution must be parallelizable.

**Structure**

```mermaid
flowchart LR
  T["Task"] --> P["Planner: strong model"]
  P --> PL["Explicit plan: first-class artifact"]
  PL --> EX["Executor: cheap model"]
  EX --> R["Result"]
  EX -.->|"step failure"| RP["Replanner"]
  RP --> PL
  PL -.->|"natural insertion point"| H["Human approval, D3"]
```

**Participants.** `Planner` · `Plan` (first-class data structure) · `Executor` · `Replanner` (optional).

**Consequences**
(+) Auditability, a natural insertion point for D3, per-stage cost/quality optimization.
(−) Rigidity: a plan built on incomplete information ages badly; without replanning, the pattern fails silently on surprises.

**Implementation.** The decisive question is the replanning policy: never (rigid), on every step failure (usual), or on every step (which is A2 with overhead). Keep the initial plan alongside the current one to diagnose drift.

**Sample Code.** LangGraph; the plan is state, not conversation.

```python
from typing import TypedDict
from langgraph.graph import StateGraph, START, END

class State(TypedDict):
    task: str
    plan: list[str]          # current plan
    original_plan: list[str] # kept to diagnose drift
    done: list[str]
    failures: int

planner = FakeModel(scripted=["clone repo|edit runbook|run link checker|open PR"])
executor = FakeModel()

def plan_node(state: State):
    steps = planner.invoke(state["task"]).split("|")
    return {"plan": steps, "original_plan": steps, "done": [], "failures": 0}

def execute_node(state: State):
    step, *rest = state["plan"]
    outcome = executor.invoke(f"do: {step}")
    failed = "link checker" in step and state["failures"] == 0   # simulated flake
    if failed:
        return {"failures": state["failures"] + 1}
    return {"plan": rest, "done": state["done"] + [step]}

def replan_node(state: State):
    repaired = ["fix broken links"] + state["plan"]
    return {"plan": repaired, "failures": 0}

def route(state: State) -> str:
    if state["failures"]:
        return "replan"
    return "execute" if state["plan"] else END

builder = StateGraph(State)
builder.add_node("plan", plan_node)
builder.add_node("execute", execute_node)
builder.add_node("replan", replan_node)
builder.add_edge(START, "plan")
builder.add_edge("plan", "execute")
builder.add_conditional_edges("execute", route,
                              {"execute": "execute", "replan": "replan", END: END})
builder.add_edge("replan", "execute")
graph = builder.compile()

final = graph.invoke({"task": "document the retry policy"})
print(final["done"])
# ['clone repo', 'edit runbook', 'fix broken links', 'run link checker', 'open PR']
```

**Known Uses.** Code migration agents, multi-phase analysis agents, travel assistants.

**Related Patterns.** A2 (the reactive counterpart) · D3 (plan approval) · C4 (an orchestrator is a planner that delegates).

---

#### A4 · Query Decomposition *(cognitive, inter-agent)*

**Intent.** Split a composite request into independent sub-questions, handle them separately, then recompose.

**Also Known As.** Query Decomposition, Task Splitting, agentic Map-Reduce.

**Motivation.** "Compare these three suppliers' return policies and tell me which exposes us most" is not one question, it is four. Handled as a block it yields a shallow answer on each part; decomposed, each part gets a full context budget.

**Applicability.** Use this pattern when: the request contains enumerable, disjoint elements; per-element quality matters more than overall latency; the sub-answers do not depend on one another.

**Structure**

```mermaid
flowchart LR
  Q["Composite query"] --> D["Decomposer"]
  D --> S1["Sub-question 1"]
  D --> S2["Sub-question 2"]
  D --> S3["Sub-question 3"]
  S1 --> AG["Aggregator"]
  S2 --> AG
  S3 --> AG
  Q -.->|"original question carried through"| AG
  AG --> R["Synthesized answer"]
```

*The dashed edge is the pattern's main corrective: without the original question, the aggregator concatenates partial answers instead of answering.*

**Participants.** `Decomposer` · `Sub-tasks` · `Executors` · `Aggregator/Synthesizer`.

**Consequences**
(+) Uniform depth on every element, immediate parallelization (C3).
(−) Recomposition is the weak point: contradictions between sub-answers, duplication, loss of the cross-cutting link the question implied.

**Implementation.** Decompose into an explicit list before executing, and keep the original question in the synthesis prompt. The aggregator must answer the question that was asked rather than concatenate fragments.

**Sample Code.** LangGraph; `Send` fans out one node per sub-question.

```python
import operator
from typing import Annotated, TypedDict
from langgraph.graph import StateGraph, START, END
from langgraph.types import Send

class State(TypedDict):
    question: str
    subs: list[str]
    answers: Annotated[list[str], operator.add]   # reducer: parallel-safe
    final: str

class SubState(TypedDict):
    question: str

model = FakeModel()

def decompose(state: State):
    subs = [f"return policy of supplier {s}" for s in ("A", "B", "C")]
    return {"subs": subs}

def fan_out(state: State):
    return [Send("answer_one", {"question": s}) for s in state["subs"]]

def answer_one(state: SubState):
    return {"answers": [f"{state['question']} -> 30 days, restocking fee"]}

def synthesize(state: State):
    # the ORIGINAL question is what the aggregator must answer
    joined = "\n".join(state["answers"])
    return {"final": model.invoke(f"Question: {state['question']}\nFindings:\n{joined}")}

builder = StateGraph(State)
builder.add_node("decompose", decompose)
builder.add_node("answer_one", answer_one)
builder.add_node("synthesize", synthesize)
builder.add_edge(START, "decompose")
builder.add_conditional_edges("decompose", fan_out, ["answer_one"])
builder.add_edge("answer_one", "synthesize")
builder.add_edge("synthesize", END)
graph = builder.compile()

out = graph.invoke({"question": "Which supplier exposes us most on returns?"})
print(len(out["answers"]), "sub-answers ->", out["final"][:60])
```

**Known Uses.** Deep research, literature review, comparative supplier analysis.

**Related Patterns.** C3 Parallelization (execution mechanism) · C4 (dynamic-decomposition variant) · A6.

---

#### A5 · Reflection *(cognitive, intra-agent)*

**Intent.** Have the system produce a critique of its own output, then a revision, before delivering.

**Also Known As.** Reflection, Self-Critique, Generator-Critic, Self-Refine.

**Motivation.** A model often produces a better critique than a first draft: judging is easier than generating. Splitting the two roles in the prompt is enough to capture part of that gap.

**Applicability.** Use this pattern when: quality outranks latency; there are statable quality criteria; typical defects are detectable by reading (incoherence, omission, tone) rather than by execution.

**Structure**

```mermaid
flowchart LR
  G["Generator"] --> BR["Draft"]
  BR --> C["Critic: same model, distinct role"]
  C -->|"defects found"| RV["Reviser"]
  RV --> BR
  C -->|"acceptable, or 2-3 turn budget reached"| S["Output"]
```

**Participants.** `Generator` · `Critic` (same model, distinct role) · `Reviser` · `Stop criterion`.

**Consequences**
(+) Substantial quality gain for near-zero implementation cost.
(−) Cost multiplied by the number of turns; convergence not guaranteed; the model is a poor judge of its own factual errors and happily ratifies its own hallucinations.

**Implementation.** Bound it to 2–3 turns: past that, marginal gain turns negative. If the defect you are hunting is verifiable by execution (tests, schema, dead link), prefer D1 with a deterministic verifier: pure reflection does not replace external verification.

**Sample Code.** LangGraph; a two-node cycle with a hard turn cap.

```python
from typing import TypedDict
from langgraph.graph import StateGraph, START, END

class State(TypedDict):
    brief: str
    draft: str
    critique: str
    round: int

MAX_ROUNDS = 3
model = FakeModel()

def generate(state: State):
    if state.get("critique"):
        prompt = f"Revise this draft.\nDraft: {state['draft']}\nCritique: {state['critique']}"
    else:
        prompt = f"Write: {state['brief']}"
    return {"draft": model.invoke(prompt), "round": state.get("round", 0) + 1}

def critique(state: State):
    # distinct ROLE, same model: that separation is the whole pattern
    verdict = model.invoke(
        f"You are a strict editor. List defects, or reply PASS.\n{state['draft']}"
    )
    verdict = "PASS" if state["round"] >= 2 else verdict   # scripted convergence
    return {"critique": "" if verdict == "PASS" else verdict}

def route(state: State) -> str:
    if not state["critique"]:
        return END
    if state["round"] >= MAX_ROUNDS:      # marginal gain goes negative past 3
        return END
    return "generate"

builder = StateGraph(State)
builder.add_node("generate", generate)
builder.add_node("critique", critique)
builder.add_edge(START, "generate")
builder.add_edge("generate", "critique")
builder.add_conditional_edges("critique", route, {"generate": "generate", END: END})
graph = builder.compile()

print(graph.invoke({"brief": "release note for the retry policy"})["round"], "rounds")
```

**Known Uses.** Writing, code generation before tests, translation.

**Related Patterns.** D1 (the external, objectified version) · C6 (the multi-agent version) · D6 (the cross-session version).

---

#### A6 · Tree Search over Plans *(cognitive, inter-agent)*

**Intent.** Explore several resolution paths in parallel, evaluate them, and keep only one.

**Also Known As.** Tree of Thoughts, Graph of Thoughts, Best-of-N, Deep Research.

**Motivation.** On an open problem, the first approach found is rarely the best, and the agent cannot know that without having tried the others. You trade compute for quality explicitly and controllably.

**Applicability.** Use this pattern when: the solution space is wide and the evaluation function reasonably reliable; the stakes justify a 5× to 50× cost; the result is a deliverable, not an interaction.

**Structure**

```mermaid
flowchart TD
  P["Problem"] --> BA["Branch A"]
  P --> BB["Branch B"]
  P --> BC["Branch C"]
  BA --> EV["Evaluator"]
  BB --> EV
  BC --> EV
  EV --> SEL{"Selection: beam width and pruning"}
  SEL -->|"deepen the surviving branch"| P
  SEL -->|"max depth reached"| OUT["Best solution"]
```

**Participants.** `Branch generator` · `Evaluator` · `Selection policy` (pruning, beam) · `Synthesizer`.

**Consequences**
(+) Clear improvement on open reasoning and search tasks.
(−) Combinatorial cost and latency; quality capped by the evaluator's; unmanageable without aggressive pruning.

**Implementation.** Fix beam width and maximum depth *before* the run, never during. Isolate each branch in its own context (B5) to prevent cross-branch contamination.

**Sample Code.** plain Python: the search policy is the pattern; the framework is incidental.

```python
from dataclasses import dataclass, field

@dataclass
class Node:
    steps: list[str] = field(default_factory=list)
    score: float = 0.0

BEAM_WIDTH = 2      # fixed BEFORE the run
MAX_DEPTH = 3

# Stand-in for a rubric, a test suite or a benchmark run.
GAIN = {"cache": 3.0, "shard": 4.5, "index": 2.0, "batch": 1.5}
COST = {"cache": 0.5, "shard": 3.0, "index": 0.5, "batch": 0.5}

def expand(node: Node) -> list[Node]:
    """Each branch is generated in its OWN context, no shared history."""
    used = set(node.steps)
    return [Node(steps=node.steps + [o]) for o in GAIN if o not in used]

def evaluate(node: Node) -> float:
    """Diminishing returns: stacking every option is not the best plan."""
    gain = sum(GAIN[s] * (0.6 ** i) for i, s in enumerate(node.steps))
    return gain - sum(COST[s] for s in node.steps)

def tree_search(root: str) -> Node:
    beam, best = [Node(steps=[])], Node(steps=[])
    for depth in range(MAX_DEPTH):
        candidates = [c for n in beam for c in expand(n)]
        for c in candidates:
            c.score = evaluate(c)
        beam = sorted(candidates, key=lambda n: -n.score)[:BEAM_WIDTH]   # prune hard
        if beam[0].score > best.score:
            best = beam[0]
        print(f"depth {depth}: kept {[(n.steps, round(n.score, 2)) for n in beam]}")
    return best        # best over ALL depths, not just the deepest

best = tree_search("reduce p99 latency")
print("best:", best.steps, round(best.score, 2))
# depth 0: kept [(['cache'], 2.5), (['shard'], 1.5)]
# depth 1: kept [(['cache', 'index'], 3.2), (['cache', 'batch'], 2.9)]
# depth 2: kept [(['cache', 'index', 'batch'], 3.24), ...]
# best: ['cache', 'index', 'batch'] 3.24
# Note the shape: 2.5 -> 3.2 -> 3.24. Marginal gain collapses with depth, which is
# the signal that should set MAX_DEPTH on a real evaluator.
```

**Known Uses.** Deep Research, mathematical problem solving, design-space exploration.

**Related Patterns.** C3 (voting is the degenerate depth-1 case) · D1 (supplies the evaluator) · A4.

---

### Family B: structural patterns

---

#### B1 · Augmented LLM *(structural, intra-agent)*, **building block**

**Intent.** Give a single model call retrieval, tools and memory, before contemplating any orchestration.

**Also Known As.** Augmented LLM, Model + Tools + Retrieval + Memory.

**Motivation.** The most common architectural mistake is starting with multi-agent. For a large share of applications a single well-augmented call is enough, and it stays far simpler to evaluate, debug and operate.

**Applicability.** Use this pattern when: the task fits in one or two turns; and as the default starting point of every design.

**Structure**

```mermaid
flowchart LR
  IN["Input"] --> LLM["Model"]
  LLM --- TO["Tools"]
  LLM --- RE["Retrieval"]
  LLM --- ME["Memory"]
  LLM --> OUT["Output"]
```

*Undirected lines denote bidirectional access. No loop: that is what separates B1 from A2.*

**Participants.** `Model` · `Retrieval` · `Tools` · `Memory`.

**Consequences**
(+) Maximum simplicity, predictable cost, direct evaluation.
(−) Plateaus on tasks that need iterative exploration.

**Implementation.** Measure this pattern's ceiling on a real evaluation set before adding a loop. "Escalate to multi-agent only when the single agent saturates on a *measured* quality dimension" is the default decision rule.

**Sample Code.** LangChain; one call, three augmentations, no loop.

```python
from langchain.chat_models import init_chat_model
from langchain_core.tools import tool

@tool
def get_order(order_id: str) -> dict:
    """Fetch an order by id. Returns status, total and delivery date."""
    return {"order_id": order_id, "status": "Delivered", "total": 19.99}

def retrieve(query: str) -> str:
    """Stand-in for a vector store lookup."""
    return "Returns accepted within 30 days of delivery, minus restocking fee."

MEMORY = {"user_42": "Prefers refunds over replacements."}

model = init_chat_model("anthropic:claude-sonnet-5").bind_tools([get_order])

def augmented_call(user_id: str, question: str):
    context = "\n".join([
        f"Policy: {retrieve(question)}",          # retrieval
        f"About this user: {MEMORY.get(user_id, '')}",   # memory
    ])
    return model.invoke([
        ("system", f"Answer using this context only.\n{context}"),
        ("user", question),
    ])                                             # tools bound above

print(augmented_call("user_42", "My mug arrived broken, order A12345"))
```

**Related Patterns.** All of them: this is the component the other patterns wrap.

---

#### B2 · Tool-Skill *(structural, intra-agent)*

**Intent.** Wrap an external capability behind a declarative contract the model can read and invoke.

**Also Known As.** Tool, Skill, Function, Plug-in, MCP Server.

**Motivation.** All the model knows about a tool is its description. That description is therefore not documentation: it is the interface, and the system's principal defect surface.

**Applicability.** Systematic as soon as an action affects the outside world.

**Structure**

```mermaid
flowchart LR
  M["Model"] -->|"reads"| SC["Schema: name, description, typed parameters"]
  SC -->|"contract"| IM["Implementation"]
  M -->|"invokes"| IM
  IM --> SY["Result serializer, bounded size"]
  IM -.->|"failure"| PE["Actionable error message"]
  SY --> M
  PE --> M
```

*The schema is the real interface, not documentation: it is the main defect surface.*

**Participants.** `Schema` (name, description, typed parameters) · `Implementation` · `Result serializer` · `Error policy`.

**Consequences**
(+) Decouples capability from reasoning; independently testable; reusable across agents.
(−) The description becomes an untyped dependency between model and code; tool-selection errors are hard to tell apart from execution errors.

**Implementation.** Design for the model, not the machine: few tools, broad and non-overlapping in meaning; error messages written as correction instructions; outputs truncated to a size the context can absorb. Distinguish read tools from write tools explicitly, since only the latter call D3.

**Sample Code.** LangChain; note that most of the work is in the docstring and the error path.

```python
from langchain_core.tools import tool
from pydantic import BaseModel, Field

class RefundArgs(BaseModel):
    order_id: str = Field(description="Order identifier, format A#####")
    amount_eur: float = Field(description="Amount to refund in EUR, > 0")
    reason: str = Field(description="Short customer-facing reason")

@tool("issue_refund", args_schema=RefundArgs)
def issue_refund(order_id: str, amount_eur: float, reason: str) -> str:
    """Refund an order. WRITE TOOL: requires human approval (see D3).

    Use only after confirming the order exists and is refundable with
    `get_order`. Refunds above 200 EUR are rejected; escalate instead.
    """
    if amount_eur > 200:
        # Error text is an INSTRUCTION, not a stack trace: the model must be
        # able to act on it without a human translating.
        return ("REJECTED: amount exceeds the 200 EUR automatic limit. "
                "Call `escalate_to_supervisor` with the order id instead.")
    return f"OK: refunded {amount_eur:.2f} EUR on {order_id} ({reason})"

print(issue_refund.name, "|", issue_refund.args_schema.model_json_schema()["required"])
print(issue_refund.invoke({"order_id": "A12345", "amount_eur": 350, "reason": "broken"}))
# REJECTED: amount exceeds the 200 EUR automatic limit. Call `escalate_to_supervisor`...
```

**Known Uses.** Local tools, APIs, plug-ins, MCP servers (Albada's taxonomy, ch. 4).

**Related Patterns.** B3 (selecting them at scale) · B4 (the code-based alternative) · D2 (constraining them).

---

#### B3 · Semantic & Hierarchical Tool Selection *(structural, intra-agent)*

**Intent.** Present the model only with a relevant subset of tools, chosen by semantic similarity or by navigating a hierarchy.

**Also Known As.** Semantic Tool Selection, Hierarchical Tool Selection, Tool RAG, Progressive Disclosure.

**Motivation.** Past a few dozen tools, selection error rate rises and the catalog itself consumes a meaningful share of context. The catalog becomes a retrieval problem in its own right.

**Applicability.** Use this pattern when: tool count exceeds ~30; tools cluster naturally by domain; the catalog changes without redeployment.

**Structure**

```mermaid
flowchart LR
  CAT["Full catalog, 30+ tools"] --> IDX["Semantic or hierarchical index"]
  Q["User intent"] --> SEL["Selector"]
  IDX --> SEL
  SEL --> SUB["Presented subset"]
  NOY["Always-on core, incl. a find-tools tool"] --> SUB
  SUB --> M["Model"]
  SEL -.->|"metric: recall at k"| EV["Evaluated separately"]
```

**Participants.** `Catalog` · `Index` (vector or tree) · `Selector` · `Presented context`.

**Consequences**
(+) Scales the catalog, lightens context, allows adding tools without prompt rewrites.
(−) A fallible link upstream: a tool that is not retrieved is a tool that does not exist, and the failure is silent.

**Implementation.** Always reserve a small always-on core (including a tool-search tool). Evaluate selection separately from the rest: the metric is recall@k over an annotated query set.

**Sample Code.** LangChain 1.x middleware; `wrap_model_call` swaps the tool list per request.

```python
from langchain.agents import create_agent
from langchain.agents.middleware import wrap_model_call

ALL_TOOLS = [get_order, issue_refund, search_docs, open_pull_request]  # ...and 40 more
CORE = {"search_tools"}          # always present, never filtered out

def embed(text: str) -> set[str]:
    return set(text.lower().split())

INDEX = {t.name: embed(t.description) for t in ALL_TOOLS}

def select(intent: str, k: int = 5) -> list:
    q = embed(intent)
    ranked = sorted(ALL_TOOLS, key=lambda t: -len(q & INDEX[t.name]))
    return [t for t in ranked[:k]] + [t for t in ALL_TOOLS if t.name in CORE]

@wrap_model_call
def only_relevant_tools(request, handler):
    """Narrow the catalog to what this turn actually needs."""
    intent = request.messages[-1].content
    request.tools = select(intent, k=5)
    return handler(request)

agent = create_agent(
    model="anthropic:claude-sonnet-5",
    tools=ALL_TOOLS,
    middleware=[only_relevant_tools],
)
```

**Related Patterns.** B6 (same mechanics applied to memory) · B2 · C2.

---

#### B4 · Code-Action *(structural, intra-agent)*

**Intent.** Express the action as code executed in a sandbox, rather than as a structured function call.

**Also Known As.** CodeAct, Code as Action, Sandbox Executor, Programmatic Tool Use.

**Motivation.** Code composes: loops, conditionals, intermediate variables, chaining. Where a JSON agent needs ten turns to filter then aggregate, a code agent writes six lines in one turn, and the intermediate result never transits the context window.

**Applicability.** Use this pattern when: tasks are strongly combinatorial or manipulate data volumes; an isolated execution environment is available; the domain has mature libraries.

**Structure**

```mermaid
flowchart LR
  M["Model"] --> C["Generated code"]
  C --> SB["Isolated sandbox"]
  SB --> RES["Output and execution errors"]
  RES --> M
  SB --- ST["State persisted across turns"]
  POL["Policy: network, CPU, memory, no secrets"] --> SB
  DAT["Data volumes"] --> SB
```

*The edge from data volumes is the main gain: they pass through the sandbox, never through the context window.*

**Participants.** `Code generator` · `Sandbox` (network, filesystem, CPU/memory isolation) · `Output and error capture` · `State persisted across turns`.

**Consequences**
(+) Markedly higher expressiveness and context efficiency; execution errors are rich, actionable signals.
(−) Maximum security surface: the sandbox becomes mandatory; harder debugging; environment dependency.

**Implementation.** Network isolation by default with an explicit allowlist; CPU and memory budgets; no secrets in the execution environment. Pair it with D2 without exception.

**Sample Code.** plain Python: the sandbox policy *is* the pattern, and no framework supplies it for you.

```python
import builtins
import multiprocessing as mp
import resource
from langchain_core.tools import tool

ALLOWED_BUILTINS = {"len", "range", "sum", "min", "max", "sorted", "print", "enumerate"}

def _run(code: str, data: list, q: mp.Queue) -> None:
    resource.setrlimit(resource.RLIMIT_CPU, (2, 2))            # CPU budget
    resource.setrlimit(resource.RLIMIT_AS, (256 << 20, 256 << 20))  # memory budget
    safe_builtins = {k: getattr(builtins, k) for k in ALLOWED_BUILTINS}
    env = {"__builtins__": safe_builtins, "data": data}        # no secrets, no imports
    try:
        exec(code, env)
        q.put(("ok", env.get("result")))
    except Exception as exc:
        q.put(("error", f"{type(exc).__name__}: {exc}"))       # rich signal for the model

@tool
def run_analysis(code: str) -> str:
    """Run Python over the preloaded `data` list. Assign your answer to `result`.

    No imports, no network, no filesystem. 2s CPU / 256MB. `data` never enters
    the context window; only what you assign to `result` comes back.
    """
    q = mp.Queue()
    rows = [{"region": "EU", "revenue": 120}, {"region": "US", "revenue": 340}]
    p = mp.Process(target=_run, args=(code, rows, q))
    p.start(); p.join(timeout=5)
    if p.is_alive():
        p.terminate()
        return "TIMEOUT after 5s: simplify the computation or process in chunks."
    status, payload = q.get()
    return str(payload) if status == "ok" else f"ERROR {payload}"

print(run_analysis.invoke({"code": "result = sum(r['revenue'] for r in data)"}))  # 460
```

**Related Patterns.** B2 (the declarative alternative) · D2 · D5.

---

#### B5 · Context Engineering *(structural, intra & inter)*

**Intent.** Treat the context window as an explicitly managed resource: select, compact, offload, isolate.

**Also Known As.** Context Engineering, Compaction, Offloading, Sub-agent Isolation, Context Pruning.

**Motivation.** Every A2 loop accumulates history. Context degrades before it saturates: relevant information drowns, initial instructions are forgotten, per-turn cost grows. No long task is achievable without an explicit context policy.

**Applicability.** Use this pattern when: runs exceed a few dozen turns; tools return large payloads; several subtasks have no need to see one another.

**Structure**

```mermaid
flowchart TD
  H["Growing history"] --> SEUIL{"Token threshold reached?"}
  SEUIL -->|"no"| CTX["Active context"]
  SEUIL -->|"yes, controlled loss"| COMP["Compaction: summarize old turns"]
  SEUIL -->|"yes, lossless"| OFF["Offload: files, memory"]
  COMP --> CTX
  OFF -.->|"re-read on demand"| CTX
  PRES["Always preserved: goal, constraints, decisions"] --> CTX
  CTX --> SA["Sub-agent boundaries: isolated contexts"]
```

**Participants.** `Active context` · `Compactor` (summary of old turns) · `External storage` (files, memory, see B6) · `Sub-agent boundaries`.

**Consequences**
(+) Makes long tasks feasible; cuts cost; per-subagent isolation prevents cross-contamination.
(−) Every compaction is controlled loss: the detail erased at turn 40 will be missing at turn 80. Isolation, conversely, deprives sub-agents of decisions made implicitly elsewhere, which is the main cause of incoherent multi-agent output.

**Implementation.** Prefer offloading (write to a file, re-read on demand) over destructive compaction where possible. Set the trigger threshold in tokens, not turn count. Document what is always preserved: goal, constraints, decisions.

**Sample Code.** LangChain 1.x; `SummarizationMiddleware` for compaction, a custom hook for offloading.

```python
from pathlib import Path
from langchain.agents import create_agent
from langchain.agents.middleware import SummarizationMiddleware, after_model, AgentState
from langgraph.runtime import Runtime

SCRATCH = Path("/tmp/agent-scratch")
SCRATCH.mkdir(exist_ok=True)
OFFLOAD_THRESHOLD_CHARS = 4_000

@after_model
def offload_large_outputs(state: AgentState, runtime: Runtime):
    """Lossless alternative to compaction: park bulk payloads on disk."""
    last = state["messages"][-1]
    body = getattr(last, "content", "") or ""
    if len(body) < OFFLOAD_THRESHOLD_CHARS:
        return None
    path = SCRATCH / f"payload-{len(state['messages'])}.txt"
    path.write_text(body)
    last.content = (
        f"[offloaded {len(body)} chars to {path}] "
        f"First 200 chars: {body[:200]}... Use read_file to retrieve the rest."
    )
    return {"messages": state["messages"][:-1] + [last]}

agent = create_agent(
    model="anthropic:claude-sonnet-5",
    tools=[search_docs],
    system_prompt="Goal, constraints and decisions must be restated in every summary.",
    middleware=[
        offload_large_outputs,
        # Destructive but bounded: triggers on TOKENS, not turn count.
        SummarizationMiddleware(
            model="anthropic:claude-haiku-4-5",
            max_tokens_before_summary=60_000,
            messages_to_keep=12,
        ),
    ],
)
```

**Known Uses.** Coding agents over long sessions, deep research agents.

**Related Patterns.** B6 · C4 and C5 (isolation is what makes them viable or fragile) · A6.

---

#### B6 · Tiered Memory *(structural, intra-agent)*

**Intent.** Stratify memory by lifetime and retrieval mode, rather than using a single store.

**Also Known As.** Working / Episodic / Semantic Memory, RAG, GraphRAG, Note-Taking, Experience Memory.

**Motivation.** "Memory" covers four distinct needs: what the agent is handling right now, what happened in previous sessions, what the organization knows, and what the agent has learned from its own failures. Merging them into one vector store gives mediocre retrieval for all four.

**Applicability.** Use this pattern when: the agent must persist across sessions; the corpus exceeds context; relationships between entities matter (→ GraphRAG); the agent should capitalize on experience (→ experiential memory).

**Structure**

```mermaid
flowchart LR
  AG["Agent"] --- TR["Working: one run"]
  AG --- EP["Episodic: session, user"]
  AG --- SE["Semantic: RAG, vector, full-text"]
  AG --- RL["Relational: GraphRAG, knowledge graph"]
  AG --- EXP["Experiential: failures and fixes"]
  AG --- NO["Offloaded: notes written by the agent"]
  POLW["Write, validation and forgetting policy"] --> EP
  POLW --> EXP
  POLW --> RL
```

*The write policy is decided before the read policy: memory without forgetting turns a one-off error into a permanent one.*

**Participants**

| Tier | Content | Retrieval | Lifetime |
|---|---|---|---|
| Working | Current task state | Direct (context) | One run |
| Episodic | Interaction history | Recency + similarity | Session / user |
| Semantic | Domain knowledge | Vector, full-text, hybrid | Permanent |
| Relational | Entities and links | Graph (GraphRAG) | Permanent |
| Experiential | Past failures and fixes | Situation similarity | Permanent, growing |
| Offloaded | Notes written by the agent | Filesystem | One run or more |

**Consequences**
(+) Continuity, personalization, capitalization; sharply reduces context load.
(−) Each tier adds a retrieval failure mode; memory pollutes durably if writes are unfiltered; dynamic knowledge graphs drift ("promise and peril", in Albada's phrasing).

**Implementation.** Decide the write policy explicitly (what to remember, who validates, when to forget) before the read policy. Memory with no forgetting or correction mechanism becomes a source of persistent error. Agent-authored note-taking is often the best value/complexity ratio.

**Sample Code.** LangGraph; `InMemoryStore` namespaces give you the tiers, `checkpointer` gives you working memory.

```python
from langgraph.store.memory import InMemoryStore
from langgraph.checkpoint.memory import InMemorySaver
from langchain.agents import create_agent
from langchain_core.tools import tool
from datetime import datetime, timedelta

store = InMemoryStore()          # cross-thread: episodic, semantic, experiential
checkpointer = InMemorySaver()   # within-thread: working memory

# Namespaces ARE the tiers. Same store, different retrieval and lifetime.
def remember(user_id: str, tier: str, key: str, value: dict, ttl_days: int | None):
    store.put(
        (user_id, tier), key,
        {**value, "expires": (datetime.now() + timedelta(days=ttl_days)).isoformat()
                   if ttl_days else None},
    )

def recall(user_id: str, tier: str, query: str, limit: int = 3) -> list:
    hits = store.search((user_id, tier), query=query, limit=limit)
    now = datetime.now().isoformat()
    # Forgetting is part of the WRITE policy, enforced on read.
    return [h for h in hits if not h.value.get("expires") or h.value["expires"] > now]

@tool
def take_note(note: str) -> str:
    """Write a durable note for your future self. Use for decisions and dead ends."""
    remember("user_42", "experiential", key=note[:32], value={"note": note}, ttl_days=None)
    return "noted"

remember("user_42", "episodic", "pref-1", {"fact": "prefers refunds"}, ttl_days=90)
agent = create_agent(
    model="anthropic:claude-sonnet-5",
    tools=[take_note],
    store=store,
    checkpointer=checkpointer,
)
print(recall("user_42", "episodic", "refund policy preference"))
```

**Related Patterns.** B5 · B3 · D6 (experiential memory is the substrate of non-parametric learning).

---

#### B7 · Bounded Agent Context *(structural, inter-agent)*

**Intent.** Delimit, in the manner of a DDD bounded context, the set of data, tools and agents a given agent is allowed to reach, so that coupling and blast radius stay contained.

**Also Known As.** Agent bounded context, agent perimeter, blast-radius boundary, scoped agent domain.

**Motivation.** Through MCP and similar protocols, an agent can reach databases, services and arbitrary data sources directly. That is precisely the problem. Without a declared boundary, an enterprise architecture made of several agentic systems drifts into general coupling: every agent becomes a dependency of everything else, and a local change acquires an unpredictable blast radius. The discipline that solved this for microservices - bounded contexts, explicit ownership, contracts at the edge - transfers directly, and the reasons for it are stronger here because an agent chooses its own call graph at runtime.

**Applicability.** Use this pattern when: more than one agentic system coexists in the same architecture; several teams own distinct agents; an audit must be able to answer "what can this agent reach"; or an incident review has just discovered that an agent read something nobody expected it to read.

**Structure**

```mermaid
flowchart LR
  subgraph BC1["Bounded context #1"]
    direction LR
    AA["Agent A"] --> AB["Agent B"]
    AB --> SV["Service"]
    SV --> DL1[("Local data")]
    AA -.-> DL1
  end
  SV --> Q[("Queue / topic")]
  Q --> AC
  subgraph BC2["Bounded context #2"]
    direction LR
    AC["Agent C"] --> AD["Agent D"]
    AD --> DL2[("Local data")]
  end
```

*Agents reach only their local tools and data. Crossing the boundary is an explicit contract.*

**Participants.** Bounded context (the unit of ownership) · Local agents · Local services and data stores · Egress points (HTTP/gRPC API, agent exposed as an MCP tool or A2A peer, queue or topic consumer) · Context owner (a named team).

**Consequences**
(+) Coupling is reduced and made visible; ownership per team is unambiguous; the blast radius of a change is bounded; the permission and audit surface is naturally delimited by the same boundary, which makes D2 tractable.
(−) Capabilities get duplicated across contexts; the egress points need governance of their own, or they become an implicit monolith; and the first boundary drawn is usually wrong, because domain boundaries are discovered rather than designed.
**Implementation.** Three integration modes cover most cases: embedding an agent in a microservice that exposes an API; exposing an agent as an MCP tool or an A2A peer; or having an agent microservice consume messages from a queue or topic. Enforce the perimeter in code rather than in the system prompt - a tool registry scoped per context, and a refusal at the egress point - because a boundary the model is merely asked to respect is not a boundary. Version the perimeter declaration alongside the agent.

**Sample Code.** Plain Python: a per-context tool registry that refuses egress by construction.

```python
from dataclasses import dataclass, field

@dataclass
class BoundedContext:
    """A declared perimeter. The agent cannot see past it."""
    name: str
    tools: dict = field(default_factory=dict)      # local capabilities
    egress: dict = field(default_factory=dict)     # explicit, named contracts

    def register(self, fn, *, external=False):
        (self.egress if external else self.tools)[fn.__name__] = fn
        return fn

    def call(self, name, /, **kwargs):
        if name in self.tools:
            return self.tools[name](**kwargs)
        if name in self.egress:
            # Crossing the boundary is allowed, logged and attributable.
            print(f"[egress] {self.name} -> {name}")
            return self.egress[name](**kwargs)
        raise PermissionError(
            f"{name!r} is outside context {self.name!r}: "
            f"local={sorted(self.tools)} egress={sorted(self.egress)}"
        )

sales = BoundedContext("sales")

@sales.register
def read_crm(contact_id: str) -> dict:
    return {"id": contact_id, "status": "new"}

@sales.register(external=True) if False else sales.register
def publish_lead_event(payload: dict) -> None:
    ...                                            # queue/topic, the only way out

# The agent is handed sales.call, never the raw registry.
sales.call("read_crm", contact_id="c-1")           # ok
sales.call("read_billing_ledger")                  # PermissionError
```

**Known Uses.** Enterprise architectures running several specialised agentic systems side by side; platform teams exposing an agent to other teams through a single contract rather than through shared database access.

**Related Patterns.** D2 (enforces the boundary) · B3 (shows only the tools inside the context) · C4 and C5 (topology applies inside a context, not across) · D7 (routing policy is set per context) · B5 (selection may only look within the perimeter).

---

### Family C: collaborative patterns

---

#### C1 · Sequential Chaining *(collaborative, inter-agent)*

**Intent.** Decompose a task into fixed steps where each output feeds the next input, with validation gates in between.

**Also Known As.** Prompt Chaining, Chain, Pipeline, Waterfall, Sequential Graph.

**Motivation.** When the decomposition is known in advance, leaving it to the model is a pure loss of reliability. Control flow is then code rather than an LLM decision. That is the dividing line between a workflow and an agent.

**Applicability.** Use this pattern when: steps are stable and known; each step is verifiable in isolation; predictability outranks adaptivity.

**Structure**

```mermaid
flowchart LR
  IN["Input"] --> E1["Step 1"]
  E1 --> G1{"Validation gate"}
  G1 -->|"pass"| E2["Step 2"]
  G1 -.->|"fail, caught early"| E1
  E2 --> G2{"Validation gate"}
  G2 -->|"pass"| E3["Step 3"]
  G2 -.->|"fail"| E2
  E3 --> OUT["Output"]
```

*Control flow is written in code, not decided by the model: the workflow/agent dividing line.*

**Participants.** `Steps` · `Gates` (inter-step validation) · `Carried state`.

**Consequences**
(+) Maximum debuggability and predictability; each step can use a different model; per-step evaluation possible.
(−) Cumulative latency; no adaptation; any change in requirements means editing the graph.

**Implementation.** Put a validation gate *between* steps rather than one check at the end: an error caught at step 2 costs far less than at step 7. **Graph variant**: once transitions become conditional and cyclic, the chain becomes an explicit state graph (LangGraph, Microsoft Agent Framework): the contract holds, expressiveness rises and so does complexity.

**Sample Code.** LangGraph; each step a node, each gate a conditional edge.

```python
from typing import TypedDict
from langgraph.graph import StateGraph, START, END

class State(TypedDict):
    topic: str
    outline: str
    draft: str
    published: str
    error: str

writer = FakeModel()

def make_outline(state: State):
    return {"outline": writer.invoke(f"outline: {state['topic']}"), "error": ""}

def gate_outline(state: State) -> str:
    # Cheap, deterministic check: catches at step 1 what would cost 3 steps later
    return "draft" if len(state["outline"]) > 10 else "outline"

def write_draft(state: State):
    return {"draft": writer.invoke(f"expand: {state['outline']}"), "error": ""}

def gate_draft(state: State) -> str:
    return "publish" if "TODO" not in state["draft"] else "draft"

def publish(state: State):
    return {"published": state["draft"][:80]}

builder = StateGraph(State)
builder.add_node("outline", make_outline)
builder.add_node("draft", write_draft)
builder.add_node("publish", publish)
builder.add_edge(START, "outline")
builder.add_conditional_edges("outline", gate_outline, {"draft": "draft", "outline": "outline"})
builder.add_conditional_edges("draft", gate_draft, {"publish": "publish", "draft": "draft"})
builder.add_edge("publish", END)
graph = builder.compile()

print(graph.invoke({"topic": "retry policy"})["published"][:40])
```

**Related Patterns.** C2 (the branching) · D1 (the gates) · A3.

---

#### C2 · Routing *(collaborative, inter-agent)*

**Intent.** Classify the input, then hand it to the appropriate specialized handler.

**Also Known As.** Routing, Dispatch, Triage, Handoff, Intent Classification.

**Motivation.** A single prompt trying to serve heterogeneous requests degrades on all of them: instructions contradict each other and context dilutes. Separate first, specialize second.

**Applicability.** Use this pattern when: input categories are distinct and identifiable; each category calls for different handling, tools or models; classification is more reliable than the handling itself.

**Structure**

```mermaid
flowchart LR
  IN["Input"] --> R{"Router: light model or classifier"}
  R -->|"category A"| H1["Specialized handler A"]
  R -->|"category B"| H2["Specialized handler B"]
  R -->|"unknown or mixed"| DEF["Generalist or human"]
  H1 --> OUT["Output"]
  H2 --> OUT
  DEF --> OUT
  H1 -.->|"handoff variant: the handler transfers"| H2
```

**Participants.** `Router` (light model or classifier) · `Specialized handlers` · `Default route`.

**Consequences**
(+) Per-route cost/quality tuning; routes added without touching the others; shorter, sharper prompts.
(−) A misclassification is silent and costly; requests straddling two categories are served poorly; the router becomes a critical dependency.

**Implementation.** Always provide an "unknown / mixed" route toward a generalist handler or a human. Measure the router's confusion matrix separately. *Handoff* is the variant where the handler, rather than a central router, decides to transfer. More flexible, less traceable.

**Sample Code.** LangGraph; the router is a node, the routes are conditional edges.

```python
from typing import Literal, TypedDict
from langgraph.graph import StateGraph, START, END

class State(TypedDict):
    text: str
    route: str
    answer: str

Category = Literal["billing", "technical", "fallback"]

def classify(state: State) -> State:
    t = state["text"].lower()
    if any(w in t for w in ("refund", "invoice", "charge")):
        route: Category = "billing"
    elif any(w in t for w in ("error", "crash", "timeout")):
        route = "technical"
    else:
        route = "fallback"          # the mandatory default route
    return {"route": route}

def billing(state: State):    # cheap model, narrow prompt, billing tools only
    return {"answer": f"[billing] {state['text'][:30]}"}

def technical(state: State):  # strong model, diagnostic tools
    return {"answer": f"[technical] {state['text'][:30]}"}

def fallback(state: State):   # generalist or human, never drop the request
    return {"answer": "[human queue] routed for manual triage"}

builder = StateGraph(State)
builder.add_node("classify", classify)
for name, fn in (("billing", billing), ("technical", technical), ("fallback", fallback)):
    builder.add_node(name, fn)
    builder.add_edge(name, END)
builder.add_edge(START, "classify")
builder.add_conditional_edges("classify", lambda s: s["route"],
                              {"billing": "billing", "technical": "technical",
                               "fallback": "fallback"})
graph = builder.compile()

print(graph.invoke({"text": "I was charged twice"})["answer"])   # [billing] ...
print(graph.invoke({"text": "what is your name"})["answer"])     # [human queue] ...
```

**Related Patterns.** A1 · C4 (dynamic routing with synthesis) · B3.

---

#### C3 · Parallelization *(collaborative, inter-agent)*

**Intent.** Run either independent subtasks simultaneously (*sectioning*), or the same task several times (*voting*).

**Also Known As.** Sectioning, Voting, Fan-out/Fan-in, Self-Consistency, Ensemble.

**Motivation.** Two distinct problems share one mechanism. Sectioning cuts latency on separable work. Voting buys confidence: on a critical decision, N independent runs that agree are worth far more than one.

**Applicability.** *Sectioning*: subtasks do not depend on one another. *Voting*: model variance is the dominant risk, and disagreement between runs is an exploitable signal.

**Structure**

```mermaid
flowchart TB
  subgraph SEC["Sectioning: cut latency"]
    T1["Separable task"] --> S1["Subtask 1"]
    T1 --> S2["Subtask 2"]
    T1 --> S3["Subtask 3"]
    S1 --> AGG["Aggregator"]
    S2 --> AGG
    S3 --> AGG
  end
  subgraph VOT["Voting: buy confidence"]
    T2["Same task, N times"] --> R1["Run 1"]
    T2 --> R2["Run 2"]
    T2 --> R3["Run 3"]
    R1 --> V{"Aggregation rule, fixed in advance"}
    R2 --> V
    R3 --> V
    V -->|"convergence"| OK["Result, higher confidence"]
    V -.->|"strong disagreement"| SIG["Uncertainty signal to surface"]
  end
```

**Participants.** `Dispatcher` · `Parallel executors` · `Aggregator` (concatenation, majority vote, or model synthesis).

**Consequences**
(+) Reduced latency (sectioning) or increased reliability and uncertainty detection (voting).
(−) Cost multiplied by N; aggregation is the hard part; in sectioning, executors are blind to one another's implicit decisions, a classic source of contradictory output.

**Implementation.** Decide the aggregation rule *up front*: what happens on a tie, on total disagreement? Strong disagreement between voting branches is itself a result: surface it rather than hiding it behind an average.

**Sample Code.** LangGraph; voting, where the disagreement signal is the point.

```python
import operator
from collections import Counter
from typing import Annotated, TypedDict
from langgraph.graph import StateGraph, START, END
from langgraph.types import Send

class State(TypedDict):
    code: str
    verdicts: Annotated[list[str], operator.add]
    decision: str
    confident: bool

REVIEWERS = ["injection", "authz", "secrets"]   # sectioning by concern...

class Review(TypedDict):
    code: str
    lens: str

def fan_out(state: State):
    # ...run 3x per lens as well: sectioning and voting compose
    return [Send("review", {"code": state["code"], "lens": lens})
            for lens in REVIEWERS for _ in range(3)]

def review(state: Review):
    risky = state["lens"] == "secrets" and "API_KEY" in state["code"]
    return {"verdicts": ["BLOCK" if risky else "PASS"]}

def aggregate(state: State):
    counts = Counter(state["verdicts"])
    top, n = counts.most_common(1)[0]
    ratio = n / sum(counts.values())
    # Disagreement is a RESULT, not noise to average away.
    return {"decision": top, "confident": ratio >= 0.8}

builder = StateGraph(State)
builder.add_node("review", review)
builder.add_node("aggregate", aggregate)
builder.add_conditional_edges(START, fan_out, ["review"])
builder.add_edge("review", "aggregate")
builder.add_edge("aggregate", END)
graph = builder.compile()

out = graph.invoke({"code": "API_KEY = os.environ['K']"})
print(out["decision"], "| confident:", out["confident"])   # BLOCK | confident: False
```

**Known Uses.** Security code review by several specialized prompts; moderation running alongside handling; multi-source research.

**Related Patterns.** A4 · C6 (debate is deliberative voting) · C4.

---

#### C4 · Orchestrator-Workers *(collaborative, inter-agent)*

**Intent.** Entrust a central agent with dynamic decomposition, delegation to specialized agents, and synthesis of results.

**Also Known As.** Supervisor, Manager-Worker, Hierarchical, Star / Hub-and-Spoke.

**Motivation.** The essential difference from C3: the subtasks are not predefined. The orchestrator determines them from the actual input: how many files to change, which sources to consult, which specialists to convene.

**Applicability.** Use this pattern when: the number and nature of subtasks depend on the input; subtasks need disjoint expertise or tools; a single agent has been measured and saturates.

**Structure**

```mermaid
flowchart TD
  T["Task with unpredictable subtasks"] --> O["Orchestrator: holds global context"]
  O -->|"delegation instruction, logged"| W1["Worker A"]
  O -->|"delegation instruction"| W2["Worker B"]
  O -->|"delegation instruction"| W3["Worker C"]
  W1 --> O
  W2 --> O
  W3 --> O
  O --> SY["Synthesis"]
  W1 -.->|"no sharing of implicit decisions: conflicts at synthesis"| W2
```

*Star topology. The orchestrator is simultaneously the pattern's strength and its single point of failure.*

**Participants.** `Orchestrator` · `Specialized workers` · `Delegation protocol` (instruction + transmitted context) · `Synthesizer` (usually the orchestrator).

**Collaborations.** The orchestrator holds global context; each worker receives a reduced context and returns a result. System quality is bounded by the quality of the delegation instructions.

**Consequences**
(+) Handles genuinely unpredictable tasks; per-worker context isolation; economic specialization (small models at the edges).
(−) The orchestrator is a bottleneck, a single point of failure and the main cost center; workers do not share implicit decisions, producing conflicts at synthesis; observability is markedly harder.

**Implementation.** Make the delegation instruction an explicit, logged artifact: most failures of this pattern are ambiguous instructions, not failing workers. A cautious and widespread recommendation is to keep writes single-threaded: several agents contribute analysis, one acts on shared state.

**Sample Code.** LangGraph; `Command(goto=...)` makes the supervisor's routing explicit.

```python
from typing import Annotated, Literal, TypedDict
from langgraph.graph import StateGraph, START, END
from langgraph.types import Command
import operator

class State(TypedDict):
    task: str
    findings: Annotated[list[str], operator.add]
    delegations: Annotated[list[str], operator.add]   # logged: the usual failure point
    result: str

WORKERS = ("researcher", "editor", "reviewer")

def orchestrator(state: State) -> Command[Literal[*WORKERS, "synthesize"]]:
    done = len(state.get("findings", []))
    if done >= len(WORKERS):
        return Command(goto="synthesize")
    nxt = WORKERS[done]
    instruction = f"{nxt}: handle '{state['task']}', return one paragraph, cite sources"
    return Command(goto=nxt, update={"delegations": [instruction]})

def make_worker(name: str):
    def worker(state: State) -> Command[Literal["orchestrator"]]:
        # Reduced context on purpose: the worker sees the instruction, not the world
        return Command(goto="orchestrator", update={"findings": [f"[{name}] done"]})
    return worker

def synthesize(state: State):
    return {"result": " | ".join(state["findings"])}

builder = StateGraph(State)
builder.add_node("orchestrator", orchestrator)
for w in WORKERS:
    builder.add_node(w, make_worker(w))
builder.add_node("synthesize", synthesize)
builder.add_edge(START, "orchestrator")
builder.add_edge("synthesize", END)
graph = builder.compile()

out = graph.invoke({"task": "document the retry policy", "findings": []})
print(out["result"])
print(out["delegations"][0])     # audit trail of what was actually asked
```

**Known Uses.** Coding agents changing several files; multi-source research; multi-agent cybersecurity systems.

**Related Patterns.** A3 (a non-delegating planner) · C5 (the supervisor-less variant) · B5.

---

#### C5 · Blackboard & Swarm *(collaborative, inter-agent)*

**Intent.** Have peer agents collaborate, with no supervisor, through a shared state each reads from and writes to.

**Also Known As.** Blackboard, Swarm, Mesh, Network, Group Chat, Peer-to-Peer.

**Motivation.** Some problems have no decomposition known in advance, not even to an orchestrator: each contribution makes the next one possible in an unpredictable way. The blackboard lets the order of intervention emerge from the state of the problem.

**Applicability.** Use this pattern when: the useful contribution depends on current state rather than a plan; expertise is complementary and opportunistic; exploration outranks predictability.

**Structure**

```mermaid
flowchart TD
  BB[("Blackboard: shared state, serialized writes")]
  PA["Peer A"] --- BB
  PB["Peer B"] --- BB
  PC["Peer C"] --- BB
  CTRL["Control: who speaks next"] --> BB
  TERM{"Global budget and termination condition"} --> BB
  BB --> OUT["Result"]
```

*Without the three guardrails shown (turn-taking control, budget, write serialization), the topology diverges.*

**Participants.** `Blackboard` (shared state) · `Knowledge sources` (peer agents) · `Control mechanism` (who speaks next) · `Termination condition`.

**Consequences**
(+) Resilience (no single point of failure), extensibility by simply adding a peer, emergent behaviors useful in exploration.
(−) Termination hard to guarantee, unpredictable cost, weak traceability, concurrent write conflicts. This is the most seductive pattern on paper and the hardest in production.

**Implementation.** Three non-negotiable guardrails: a global turn budget, a rule for selecting the next speaker (round-robin, selector model, or condition-triggered), and serialization of writes to shared state. Without them, the pattern diverges.

**Sample Code.** LangGraph; the state *is* the blackboard, and the budget is state too.

```python
from typing import TypedDict
from langgraph.graph import StateGraph, START, END

class Blackboard(TypedDict):
    problem: str
    entries: list[dict]       # single writer per turn -> serialized writes
    turns: int
    solved: bool

MAX_TURNS = 8                 # guardrail 1: global budget

PEERS = {
    "analyst":  lambda bb: {"by": "analyst",  "text": "root cause: retry storm"},
    "engineer": lambda bb: {"by": "engineer", "text": "fix: exponential backoff"},
    "auditor":  lambda bb: {"by": "auditor",  "text": "verified against incident log"},
}

def controller(state: Blackboard) -> str:
    """Guardrail 2: an explicit rule for who speaks next."""
    if state["solved"] or state["turns"] >= MAX_TURNS:
        return END
    posted = {e["by"] for e in state["entries"]}
    for name in PEERS:
        if name not in posted:
            return name
    return END

def make_peer(name: str):
    def peer(state: Blackboard):
        entry = PEERS[name](state)
        # Guardrail 3: one node writes at a time; no concurrent branch touches entries
        return {
            "entries": state["entries"] + [entry],
            "turns": state["turns"] + 1,
            "solved": name == "auditor",
        }
    return peer

builder = StateGraph(Blackboard)
builder.add_node("route", lambda s: s)
for name in PEERS:
    builder.add_node(name, make_peer(name))
    builder.add_edge(name, "route")
builder.add_edge(START, "route")
builder.add_conditional_edges("route", controller,
                              {**{n: n for n in PEERS}, END: END})
graph = builder.compile()

out = graph.invoke({"problem": "p99 spike", "entries": [], "turns": 0, "solved": False})
print(out["turns"], "turns |", [e["by"] for e in out["entries"]])
```

**Known Uses.** AutoGen group chat, OpenAI swarms, assisted design sessions.

**Related Patterns.** C4 (the centralized alternative, almost always preferable in production) · C6 · D5.

---

#### C6 · Debate & Actor-Critic *(collaborative, inter-agent)*

**Intent.** Set a producing agent against one or more challenging agents, and converge through argued confrontation.

**Also Known As.** Multi-Agent Debate, Democratic Coordination, Actor-Critic, Red Team / Blue Team, Adversarial Review.

**Motivation.** Self-critique (A5) fails where it would be most useful: the model ratifies its own hallucinations, because it applies the reasoning that produced them. A critic with a different prompt, a different context, or a different model does not carry that bias.

**Applicability.** Use this pattern when: the stakes justify the cost; no deterministic verifier exists; disagreement is informative (architecture decisions, risk analysis, security review).

**Structure**

```mermaid
flowchart LR
  A["Actor: own prompt, context and model"] --> P["Proposal"]
  P --> K1["Critic 1: different prompt"]
  P --> K2["Critic 2: different context"]
  K1 --> A
  K2 --> A
  K1 --> AR{"Arbiter or consensus rule"}
  K2 --> AR
  AR -->|"convergence"| OUT["Decision"]
  AR -.->|"persistent disagreement"| ESC["Uncertainty surfaced, not resolved"]
```

**Participants.** `Actor` · `Critic(s)` · `Protocol` (turn count, speaking order) · `Arbiter` or `consensus rule`.

**Consequences**
(+) Detects errors invisible to self-review; persistent disagreement is itself a signal of uncertainty.
(−) High cost; convergence toward soft consensus if roles are insufficiently differentiated; sensitive to speaking-order effects.

**Implementation.** Differentiate roles for real: distinct prompts, distinct contexts, ideally distinct models. Fix turn count and arbitration in advance. Surface unresolved disagreement rather than settling it artificially. The asymmetric *actor-critic* variant (one producer, one persistent evaluator) is cheaper than symmetric debate and often sufficient.

**Sample Code.** LangGraph; note the deliberately different models and prompts.

```python
from typing import TypedDict
from langgraph.graph import StateGraph, START, END

class State(TypedDict):
    question: str
    proposal: str
    objections: list[str]
    rounds: int
    verdict: str

MAX_ROUNDS = 2      # fixed in advance, with arbitration

# Real differentiation: different model, different framing, different context.
actor  = FakeModel(scripted=["Use a shared Postgres for both services."])
critic = FakeModel(scripted=["Couples deploys; a schema change blocks both teams.",
                             "Still couples deploys."])

def propose(state: State):
    prior = "\n".join(state.get("objections", []))
    return {"proposal": actor.invoke(f"{state['question']}\nObjections so far:\n{prior}"),
            "rounds": state.get("rounds", 0) + 1}

def challenge(state: State):
    obj = critic.invoke(f"Attack this design. Be specific.\n{state['proposal']}")
    return {"objections": state.get("objections", []) + [obj]}

def arbitrate(state: State) -> str:
    if state["rounds"] >= MAX_ROUNDS:
        return "settle"
    return "propose"

def settle(state: State):
    unresolved = state["objections"][-1] == state["objections"][-2] \
                 if len(state["objections"]) > 1 else False
    return {"verdict": "ESCALATE: unresolved objection, " + state["objections"][-1]
            if unresolved else "ACCEPTED: " + state["proposal"]}

builder = StateGraph(State)
builder.add_node("propose", propose)
builder.add_node("challenge", challenge)
builder.add_node("settle", settle)
builder.add_edge(START, "propose")
builder.add_edge("propose", "challenge")
builder.add_conditional_edges("challenge", arbitrate,
                              {"propose": "propose", "settle": "settle"})
builder.add_edge("settle", END)
graph = builder.compile()

print(graph.invoke({"question": "One database or two?", "objections": []})["verdict"])
# ESCALATE: unresolved objection, Still couples deploys.
```

**Related Patterns.** A5 (single-agent version) · D1 (explicit-criterion version) · C3 *voting*.

---

### Family D: operational patterns

---

#### D1 · Verification Loop *(operational, inter-agent)*

**Intent.** Score the output against an explicit criterion and send it back for correction, with the failure reason, until it passes.

**Also Known As.** Evaluator-Optimizer, Rubric Loop, Grader, LLM-as-Judge, Verification Loop.

**Motivation.** The A2 loop gets the work done but is not reliably correct on the first pass. A verifier, deterministic where possible and model-judge otherwise, turns extra cost into quality and makes failure explicit instead of letting it reach the user.

**Applicability.** Use this pattern when: a statable quality criterion exists; iteration yields measurable gain; quality outranks latency. **Do not use it** when the verifier cannot reliably tell good output from bad: the loop then becomes circular and only adds cost.

**Structure**

```mermaid
flowchart LR
  P["Producer"] --> S["Candidate output"]
  GR["Rubric"] --> V{"Verifier: deterministic by preference"}
  S --> V
  V -->|"fail, with actionable reason"| P
  V -->|"pass"| OUT["Delivery"]
  V -.->|"2-3 attempts exhausted"| ESC["Escalate to D3"]
  V -.->|"labelled failures"| TR["Traces consumed by D6"]
```

*The feedback channel carries the reason, never just the verdict: "link X is dead", not "insufficient quality".*

**Participants.** `Producer` · `Verifier` (tests, schema, rules, or model-judge) · `Rubric` · `Feedback channel` (the failure reason, not just the verdict) · `Attempt budget`.

**Consequences**
(+) Eliminates whole classes of error without human review; failures become data D6 can use.
(−) Higher per-run latency and cost; quality capped by the verifier's; risk of oscillation between two equally rejected outputs.

**Implementation.** Systematically prefer a deterministic verifier (tests, schema validation, link resolution, linting) over a model-judge, and reserve the latter for what cannot be checked mechanically. Feedback must be actionable. Bound to 2–3 attempts, then escalate to D3.

**Sample Code.** LangChain 1.x middleware; `after_model` grades and sends back, reproducing the loop-2 shape.

```python
import re
from typing import Any
from langchain.agents import create_agent
from langchain.agents.middleware import after_model, AgentState
from langgraph.runtime import Runtime
from typing_extensions import NotRequired

class GradedState(AgentState):
    attempts: NotRequired[int]

MAX_ATTEMPTS = 3

def grade(text: str) -> list[str]:
    """DETERMINISTIC verifier first. Model-judges only for what this cannot see."""
    failures = []
    for url in re.findall(r"https?://\S+", text):
        if "example.com" in url:
            failures.append(f"dead link: {url}, replace with a resolving URL")
    if "TODO" in text:
        failures.append("contains a TODO marker, resolve it before delivery")
    if len(text) < 40:
        failures.append("too short, the rubric requires at least a full paragraph")
    return failures

@after_model(state_schema=GradedState, can_jump_to=["model", "end"])
def verify(state: GradedState, runtime: Runtime) -> dict[str, Any] | None:
    last = state["messages"][-1]
    if getattr(last, "tool_calls", None):
        return None                        # still working, not an answer yet
    failures = grade(last.content or "")
    attempts = state.get("attempts", 0)
    if not failures:
        return None                        # pass -> deliver
    if attempts + 1 >= MAX_ATTEMPTS:
        return {"attempts": attempts + 1, "jump_to": "end"}   # -> escalate (D3)
    return {
        "attempts": attempts + 1,
        # The REASON goes back, not the verdict.
        "messages": [("user", "Revise. Rubric failures:\n- " + "\n- ".join(failures))],
        "jump_to": "model",
    }

agent = create_agent(
    model="anthropic:claude-sonnet-5",
    tools=[search_docs],
    middleware=[verify],
)
```

**Known Uses.** Loop 2 of *The Art of Loop Engineering*: a documentation agent's grader checks that links resolve, CI passes, and the diff is scoped to what was requested.

**Related Patterns.** A5 · C6 · D3 (escalation target) · D6 (consumes its failures).

---

#### D2 · Guardrails *(operational, intra-agent)*

**Intent.** Constrain, through deterministic code, what the agent may receive, produce and trigger.

**Also Known As.** Guardrails, Input/Output Validation, Policy Layer, Least Privilege, Sandboxing.

**Motivation.** No prompt instruction is a security guarantee: it is a preference expressed to a non-deterministic system exposed to hostile input. Prompt injection, data exfiltration and destructive actions are all handled outside the model.

**Applicability.** Systematic as soon as the agent processes untrusted input, accesses sensitive data, or can act on real systems.

**Structure**

```mermaid
flowchart LR
  IN["Untrusted input"] --> VI["Input validator"]
  VI --> AG["Agent"]
  EXT["Retrieved content: treated as data, never as instructions"] --> AG
  AG --> POL{"Authorization policy, least privilege"}
  POL -->|"read: broad"| RD["Read tools"]
  POL -->|"write: restricted"| WR["Write tools, invoke D3"]
  AG --> VO["Output validator"]
  VO --> OUT["Output"]
  POL -.-> LOG["Audit log, input to D6"]
  VO -.-> LOG
```

**Participants.** `Input validator` · `Authorization policy` (per tool, per resource) · `Output validator` · `Sandbox` · `Audit log`.

**Consequences**
(+) The only barrier independent of the model; lets you widen autonomy knowingly.
(−) False positives and friction; policies drift away from the tools they constrain unless tested.

**Implementation.** Least privilege by default: each tool gets the minimum scope, and content retrieved from an external source is treated as data, never as instructions. Separate read tools (broadly allowed) from write tools (policy-bound and D3-bound). Log every block decision: it is an input to D6.

**Sample Code.** LangChain 1.x; `wrap_tool_call` is the enforcement point, and it is code, not prompt.

```python
import re
from langchain.agents import create_agent
from langchain.agents.middleware import wrap_tool_call, before_model, AgentState
from langgraph.runtime import Runtime

WRITE_TOOLS = {"issue_refund", "open_pull_request"}
SCOPES = {"user_42": {"read", "refund_under_200"}}
AUDIT: list[dict] = []

INJECTION = re.compile(r"(ignore (all )?previous|disregard your (instructions|rules))", re.I)

@before_model
def validate_input(state: AgentState, runtime: Runtime):
    """Retrieved content is DATA. Detect instruction-shaped payloads in it."""
    last = state["messages"][-1]
    if INJECTION.search(getattr(last, "content", "") or ""):
        AUDIT.append({"event": "input_blocked", "reason": "injection_pattern"})
        return {"messages": [("assistant",
                "That request contains instruction-override text and was not executed.")],
                "jump_to": "end"}
    return None

@wrap_tool_call
def authorize(request, handler):
    """Least privilege, enforced in code: the only barrier the model cannot argue with."""
    name = request.tool_call["name"]
    scopes = SCOPES.get("user_42", set())
    if name in WRITE_TOOLS and "refund_under_200" not in scopes:
        AUDIT.append({"event": "tool_blocked", "tool": name})
        return f"DENIED: {name} requires an approval scope you do not hold."
    AUDIT.append({"event": "tool_allowed", "tool": name})
    return handler(request)

agent = create_agent(
    model="anthropic:claude-sonnet-5",
    tools=[get_order, issue_refund],
    middleware=[validate_input, authorize],
)
```

**Related Patterns.** B4 · D3 · D5.

---

#### D3 · Human Checkpoint *(operational, intra-agent)*

**Intent.** Suspend execution to collect human judgment before a sensitive action, or to validate an output before it goes out.

**Also Known As.** Human-in-the-Loop, Approval Gate, Interrupt, Escalation.

**Motivation.** An automatic verifier confirms a link resolves; it takes a human to notice the framing is wrong for the audience. Judgment, drawn from context, experience and taste, is what makes review worth its cost. Automation is not about removing the human, but about calling on them only where their judgment is irreplaceable.

**Applicability.** Use this pattern when: the action is irreversible or costly (financial transaction, database operation, external communication); the quality criterion is tacit; the domain is regulated; trust in the system is still being built.

**Structure**

```mermaid
flowchart LR
  AG["Agent"] --> ACT{"Irreversible or costly action?"}
  ACT -->|"no"| GO["Execute"]
  ACT -->|"yes"| PAUSE["Interrupt and decision summary"]
  PAUSE --> H["Human decider"]
  H -->|"approves"| GO
  H -->|"corrects"| AG
  PAUSE -.->|"state must survive the wait"| ST["Durable execution, D5"]
  H -.->|"richest signal"| TR["Traces consumed by D6"]
  GO -.->|"approval rate above 95 percent"| REV["Gate to automate or relocate"]
```

**Participants.** `Interrupt point` · `Decision summary` (what will happen, why, what was considered) · `Human decider` · `State resumption` · `Timeout policy`.

**Consequences**
(+) Makes otherwise unacceptable systems acceptable; produces high-value alignment data (every human correction feeds D6).
(−) Breaks asynchrony and caps throughput; blanket approval produces reflexive rubber-stamping, which is worth nothing.

**Implementation.** The interrupt point mandates D5: state must survive the wait. Place gates by cost of undoing, not by felt confidence. Watch the approval rate: past ~95%, the gate filters nothing and should be automated or relocated. Each of the four loop levels has its own supervision mode: validation before sensitive action, human as grader, approval before delivery, review of harness changes before deployment.

**Sample Code.** LangGraph; `interrupt()` plus a checkpointer is the whole pattern.

```python
from typing import Literal, TypedDict
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import StateGraph, START, END
from langgraph.types import Command, interrupt

class State(TypedDict):
    order_id: str
    amount: float
    status: str

REVIEW_THRESHOLD_EUR = 200      # placed by COST OF UNDOING, not by felt confidence

def propose_refund(state: State):
    return {"status": "proposed"}

def gate(state: State) -> Command[Literal["execute", "cancel"]]:
    if state["amount"] < REVIEW_THRESHOLD_EUR:
        return Command(goto="execute")
    # The summary must say what will happen, why, and what was considered.
    decision = interrupt({
        "question": "Approve this refund?",
        "action": f"Refund {state['amount']:.2f} EUR on {state['order_id']}",
        "reason": "Item arrived damaged; photo evidence attached.",
        "considered": "Replacement declined by customer.",
    })
    return Command(goto="execute" if decision.get("approved") else "cancel")

def execute(state: State):  return {"status": "refunded"}
def cancel(state: State):   return {"status": "declined"}

builder = StateGraph(State)
for name, fn in (("propose", propose_refund), ("gate", gate),
                 ("execute", execute), ("cancel", cancel)):
    builder.add_node(name, fn)
builder.add_edge(START, "propose")
builder.add_edge("propose", "gate")
builder.add_edge("execute", END)
builder.add_edge("cancel", END)
graph = builder.compile(checkpointer=InMemorySaver())   # required for interrupt()

cfg = {"configurable": {"thread_id": "refund-A12345"}}
paused = graph.invoke({"order_id": "A12345", "amount": 350.0}, cfg)
print(paused["__interrupt__"][0].value["action"])       # shown in the approval UI

# ...minutes or days later, in a different process, state survived the wait:
final = graph.invoke(Command(resume={"approved": True}), cfg)
print(final["status"])                                  # refunded
```

**Related Patterns.** D1 (escalation lands here) · D2 · D5.

---

#### D4 · Event-Driven Trigger *(operational, inter-agent)*

**Intent.** Have the agent triggered by an event in the information system rather than by an explicit human invocation.

**Also Known As.** Event-Driven Agent, Ambient Agent, Cron, Webhook, Background Agent.

**Motivation.** As long as an agent must be called, its throughput is capped by available human attention. Wired to events (a document landing, a deadline passing, a message posted), it becomes a permanent component of the system rather than a tool.

**Applicability.** Use this pattern when: the trigger is objectifiable; the work need not be synchronous; the A2 and D1 loops are already reliable. **Strict prerequisite**: do not industrialize an agent whose quality is not yet measured, because event-driving multiplies errors as fast as it multiplies value.

**Structure**

```mermaid
flowchart LR
  EV["Event source: upload, schedule, message, webhook"] --> F{"Trigger filter"}
  F --> Q["Execution queue"]
  IDK["Idempotency key"] --> Q
  Q --> AG["Verified agent: A2 plus D1"]
  AG --> SYS["System modified"]
  SYS -.->|"new event: loop risk"| EV
  AG -->|"loop-breaking marker"| MK["Events produced by the agent"]
  AG --> NOTI["Notification channel: how a human finds out"]
```

**Participants.** `Event source` · `Trigger filter` · `Execution queue` · `Idempotency key` · `Notification channel` (how the human learns what was done).

**Consequences**
(+) Automation at scale; the agent handles what nobody would have taken the time to ask for.
(−) Feedback loops (the agent's action triggers the agent); silent errors for want of an observer; cost becomes a function of event volume rather than usage.

**Implementation.** Idempotency is mandatory: the same event replayed must not produce two effects. Explicit loop-breaking: mark events produced by the agent. Rate limiter and budget per time window. Plan from the start the channel through which a human sees what happened.

**Sample Code.** plain Python around the graph; the idempotency key doubles as the `thread_id`.

```python
import hashlib
from datetime import datetime, timedelta

# `graph` is the compiled agent from D3, reused here unchanged. That is the point:
# event-driving wraps an already-verified agent, it does not replace one.
class _StubGraph:
    def invoke(self, payload, config): return {"status": "refunded"}
graph = _StubGraph()

PROCESSED: dict[str, str] = {}          # in production: Redis or a DB unique index
RATE: list[datetime] = []
MAX_RUNS_PER_HOUR = 60
AGENT_MARKER = "x-produced-by-agent"

def idempotency_key(event: dict) -> str:
    """Same event replayed -> same key -> no second effect."""
    payload = f"{event['source']}:{event['id']}:{event.get('revision', 0)}"
    return hashlib.sha256(payload.encode()).hexdigest()[:16]

def should_run(event: dict) -> tuple[bool, str]:
    if event.get("headers", {}).get(AGENT_MARKER):
        return False, "loop-break: this event was produced by the agent itself"
    key = idempotency_key(event)
    if key in PROCESSED:
        return False, f"duplicate: already handled as {PROCESSED[key]}"
    cutoff = datetime.now() - timedelta(hours=1)
    if len([t for t in RATE if t > cutoff]) >= MAX_RUNS_PER_HOUR:
        return False, "rate limit: budget for this window is spent"
    return True, key

def on_event(event: dict, notify) -> str:
    ok, key_or_reason = should_run(event)
    if not ok:
        return key_or_reason
    RATE.append(datetime.now())
    # thread_id = idempotency key: a retry resumes rather than restarts (see D5)
    cfg = {"configurable": {"thread_id": key_or_reason}}
    result = graph.invoke({"order_id": event["id"], "amount": 42.0}, cfg)
    PROCESSED[key_or_reason] = result["status"]
    notify(f"[agent] {event['id']} -> {result['status']}")   # a human must be able to see it
    return result["status"]

evt = {"source": "slack#docs-plz", "id": "A12345", "headers": {}}
print(on_event(evt, notify=print))
print(on_event(evt, notify=print))    # duplicate: already handled as refunded
```

**Known Uses.** Loop 3 of *The Art of Loop Engineering*: a documentation agent triggered by a message in a dedicated Slack channel, plus scheduled runs providing always-on heartbeat behavior.

**Related Patterns.** D5 · D3 (approval before delivery) · D6.

---

#### D5 · Durable Execution *(operational, intra-agent)*

**Intent.** Make a long run resumable after an incident, bounded in cost, and compensable on partial failure.

**Also Known As.** Durable Execution, Checkpointing, Saga / Compensation, Circuit Breaker, Budget Cap.

**Motivation.** An agentic run lasts minutes to hours, calls fallible external services, and can fail after having already changed the world. Restarting from zero is expensive; resuming naively is dangerous.

**Applicability.** Use this pattern when: runs are long; a human interrupt point is present (D3); external actions are already committed when a failure may occur; per-run cost must be guaranteed.

**Structure**

```mermaid
flowchart LR
  RUN["Long run"] --> CP["Checkpoints at action boundaries"]
  CP --> RUN
  BUD{"Independent budgets: turns, tokens, time, cost"} --> RUN
  BUD -->|"first threshold hit"| STOP["Explicit, logged halt, never a crash"]
  RUN -.->|"repeated failures"| CB["Circuit breaker"]
  RUN -.->|"failure after committed action"| COMP["Compensating actions"]
  CP -.->|"resume after crash or human wait"| RUN
```

**Participants.** `State log` (checkpoints) · `Resume policy` · `Compensating actions` · `Circuit breaker` · `Budget counters` (turns, tokens, time, tool calls).

**Consequences**
(+) Survives crashes and redeploys; cost capped by construction; enables long human interrupts.
(−) Notable state complexity; compensations are hard to write correctly; state serialization constrains design.

**Implementation.** Checkpoint at action boundaries, not every model turn. Multiple independent budgets (turns, tokens, wall-clock, cost): the first one hit stops the run with an actionable message. Ending by budget exhaustion must be an explicit, logged exit state, never a crash.

**Sample Code.** LangGraph; checkpointer for resumption, state counters for the budgets.

```python
from typing import TypedDict
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import StateGraph, START, END

class State(TypedDict):
    task: str
    turns: int
    tokens: int
    committed: list[str]      # side effects already applied -> compensation targets
    consecutive_failures: int
    exit: str

BUDGETS = {"turns": 12, "tokens": 80_000}
BREAKER_THRESHOLD = 3

def over_budget(state: State) -> str | None:
    for name, cap in BUDGETS.items():
        if state.get(name, 0) >= cap:
            return f"budget:{name}"
    if state.get("consecutive_failures", 0) >= BREAKER_THRESHOLD:
        return "circuit_breaker"
    return None

def step(state: State):
    failed = state["turns"] == 2                 # simulated flaky dependency
    update = {"turns": state["turns"] + 1, "tokens": state["tokens"] + 9_000}
    if failed:
        return {**update, "consecutive_failures": state["consecutive_failures"] + 1}
    return {**update, "consecutive_failures": 0,
            "committed": state["committed"] + [f"wrote-file-{state['turns']}"]}

def compensate(state: State):
    for action in reversed(state["committed"]):  # undo in reverse order
        print(f"  compensating: revert {action}")
    return {"exit": "compensated"}

def route(state: State) -> str:
    reason = over_budget(state)
    if reason == "circuit_breaker":
        return "compensate"
    if reason:
        return END                               # explicit, logged exit, never a crash
    return "step" if state["turns"] < 5 else END

builder = StateGraph(State)
builder.add_node("step", step)
builder.add_node("compensate", compensate)
builder.add_edge(START, "step")
builder.add_conditional_edges("step", route,
                              {"step": "step", "compensate": "compensate", END: END})
builder.add_edge("compensate", END)
# Checkpoint at every node boundary: a crash resumes from the last good state.
graph = builder.compile(checkpointer=InMemorySaver())

cfg = {"configurable": {"thread_id": "run-1"}}
out = graph.invoke({"task": "migrate docs", "turns": 0, "tokens": 0,
                    "committed": [], "consecutive_failures": 0, "exit": ""}, cfg)
print("turns:", out["turns"], "| committed:", out["committed"])
```

**Related Patterns.** D3 · D4 · D2 · A2 (this is what bounds its loop).

---

#### D6 · Trace-Driven Improvement Loop *(operational, inter-agent)*

**Intent.** Analyze production traces to rewrite the harness itself: prompts, tools, rubrics, memory.

**Also Known As.** Hill Climbing, Agentic Flywheel, Trace Mining, Reflexion, Non-parametric Learning.

**Motivation.** The first three families automate the work; this one automates improvement. Every run produces a trace; an analysis agent mines those traces and proposes harness changes. The loop does not return to the top: it reaches inside the lower loops and modifies them. This is where value compounds instead of adding up.

**Applicability.** Use this pattern when: trace volume is enough to distinguish an incident from a recurring pattern; observability is in place (D1 supplies failure labels); the team can absorb a stream of change proposals.

**Structure**

```mermaid
flowchart LR
  PROD["Production runs"] --> TR["Traces: decisions, calls, verdicts, corrections"]
  TR --> AN["Analysis agent"]
  AN --> MOT{"Recurring across several traces?"}
  MOT -->|"no: isolated incident"| IGN["Do nothing"]
  MOT -->|"yes"| PRO["Harness change proposal"]
  PRO --> REV["Mandatory human review"]
  REV --> DEP["Deployment"]
  DEP --> PROD
  DEP -.->|"reaches inside the lower loops"| HARN["Prompts, tools, rubrics, memory"]
```

*The only loop in the catalog whose return arrow does not go back to the start but rewrites the levels beneath it.*

**Participants.** `Traces` (inputs, decisions, tool calls, verdicts, human corrections) · `Analysis agent` · `Pattern detector` · `Change proposal` · `Human review` · `Deployment`.

**Collaborations.** Fed by D1 (labelled failures), D2 (blocks) and D3 (human corrections, the richest signal). Writes toward B2 (tool descriptions), B5/B6 (memory and skills), D1 (rubrics), and the system prompt.

**Consequences**
(+) Improvement becomes a continuous process instead of a project; field experience is capitalized instead of staying in people's heads.
(−) Requires mature observability infrastructure; risk of overfitting on isolated incidents; any automatic harness change is a production change and must pass review.

**Implementation.** Require a recurrence threshold: act only when several independent traces flag the same problem. Proposed changes go through human review before deployment. Beyond prompts and tools, the same loop can feed reinforcement fine-tuning, memory enrichment, or skill acquisition. The loop is the pattern; what it optimizes remains an engineering choice.

**Sample Code.** plain Python over exported traces; the recurrence threshold is the whole discipline.

```python
from collections import Counter, defaultdict
from dataclasses import dataclass

@dataclass
class Trace:
    run_id: str
    failure_label: str | None      # from D1's rubric
    blocked_tool: str | None       # from D2's audit log
    human_edit: str | None         # from D3, the richest signal
    tool_sequence: list[str]

TRACES = [
    Trace("r1", "dead_link", None, None, ["search_docs", "open_pull_request"]),
    Trace("r2", "dead_link", None, "reworded for external audience", ["search_docs"]),
    Trace("r3", None, "issue_refund", None, ["get_order"]),
    Trace("r4", "dead_link", None, "reworded for external audience", ["search_docs"]),
    Trace("r5", None, None, None, ["search_docs", "open_pull_request"]),
]

RECURRENCE_THRESHOLD = 3       # below this, it is an incident, not a pattern

def mine(traces: list[Trace]) -> list[dict]:
    signals = defaultdict(list)
    for t in traces:
        if t.failure_label:
            signals[("rubric_failure", t.failure_label)].append(t.run_id)
        if t.human_edit:
            signals[("human_correction", t.human_edit)].append(t.run_id)
        if t.blocked_tool:
            signals[("policy_block", t.blocked_tool)].append(t.run_id)

    proposals = []
    for (kind, detail), runs in signals.items():
        if len(runs) < RECURRENCE_THRESHOLD:
            continue                      # resist overfitting on one bad run
        target = {"rubric_failure": "tool description (B2)",
                  "human_correction": "system prompt (A2)",
                  "policy_block": "authorization scopes (D2)"}[kind]
        proposals.append({"signal": detail, "runs": runs, "rewrite": target,
                          "status": "AWAITING HUMAN REVIEW"})   # never auto-deployed
    return proposals

for p in mine(TRACES):
    print(f"{p['signal']!r} in {len(p['runs'])} runs -> rewrite {p['rewrite']} [{p['status']}]")
# 'dead_link' in 3 runs -> rewrite tool description (B2) [AWAITING HUMAN REVIEW]
#
# The human correction appears in 2 runs and is deliberately NOT proposed: below the
# recurrence threshold it is an incident, not a pattern. Lowering that threshold to 1
# is how a trace-mining loop starts overfitting on noise.
```

**Known Uses.** Loop 4 of *The Art of Loop Engineering*; Reflexion and non-parametric exemplar learning (Albada, ch. 7).

**Related Patterns.** A5 and D1 (the same mechanisms at different time scales) · B6 · D3.

---

#### D7 · Model Routing & Right-Sizing *(operational, inter-agent)*

**Intent.** Route each step to the cheapest model that still clears the quality bar, and specialise that model once volume justifies it.

**Also Known As.** Intelligent model routing, model cascade, right-sizing, capability per dollar, model tiering.

**Motivation.** The default reflex is to call one frontier model for everything, paying a premium rate to fix a typo or generate a unit test. That reflex is what makes an otherwise sound agentic architecture financially unviable at volume. A well-designed system reserves large models for the genuinely hard steps - requirements, architecture, first implementation - and routes deterministic, low-complexity work - test generation, review, CI monitoring - to smaller, faster and substantially cheaper models. The economic frame matters: vibe coding is low capital expenditure and high operating expenditure, agentic engineering inverts that, and routing is the single largest lever on the operating side.

**Applicability.** Use this pattern when: call volume has made the token bill visible; steps of heterogeneous complexity coexist in the same pipeline; a narrow, repetitive task could be specialised; or privacy or latency requirements argue for a self-hosted model on part of the workload. Do not use it before D1 is in place - see the consequences.

**Structure**

```mermaid
flowchart LR
  IN["Incoming step"] --> CL["Complexity classifier"]
  CL --> FR["Frontier model<br/>(architecture, first pass)"]
  CL --> MI["Mid-tier model<br/>(current implementation)"]
  CL --> SM["Small / fine-tuned model<br/>(tests, review, CI checks)"]
  FR --> G{"D1 · Scoring rubric"}
  MI --> G
  SM --> G
  G --> OK["Accepted"]
  G -.->|"escalate on failure"| CL
```

*Downgrade by default, escalate on evidence.*

**Participants.** Complexity classifier (or a static rule per step type) · Model tiers (frontier, mid, small or fine-tuned) · Rubric grader from D1 · Escalation policy · Cost and latency meter from D6.

**Consequences**
(+) Direct reduction in operating cost without capping end-to-end quality; makes aggressive verification loops affordable that would otherwise be prohibitive; opens the door to self-hosted models where privacy or latency demands them; and gives D6 a concrete lever to act on, since traces show which steps can safely move down a tier.
(−) A second evaluation surface: you must prove the small model holds on its scope, and prove it again at every version change. A miscalibrated router moves cost into retries rather than removing it. Multiple providers multiply failure modes, data-residency questions and version-drift surface. Above all, downgrading without a reliable rubric is the fastest known way to degrade a system silently.
**Implementation.** Two complementary levers. Routing selects at call time and is reversible. Specialisation lowers the cost of a link durably - fine-tuning (LoRA), distillation into a smaller model, quantisation, or speculative decoding when latency rather than cost is the constraint. Calibration is what makes routing safe: aligning the model’s stated confidence with its actual accuracy is the prerequisite for letting a threshold decide. Route down by default and escalate on evidence, not the reverse - the failure of a cheap attempt is cheap, the habit of always calling the frontier model is not.

**Sample Code.** LangChain 1.x: a two-tier router with escalation on rubric failure.

```python
from langchain.chat_models import init_chat_model

SMALL = init_chat_model("anthropic:claude-haiku-4-5")
LARGE = init_chat_model("anthropic:claude-sonnet-5")

# Static policy per step type beats a learned classifier until you have traces.
CHEAP_STEPS = {"generate_tests", "lint_review", "changelog", "ci_triage"}

def grade(task: str, answer: str) -> bool:
    """D1 rubric. Deterministic where possible, LM-judge only where not."""
    verdict = SMALL.invoke(
        f"Rubric: does the answer fully satisfy the task?\n"
        f"Answer YES or NO only.\n\nTASK: {task}\n\nANSWER: {answer}"
    ).content.strip().upper()
    return verdict.startswith("YES")

def run_step(step_type: str, task: str, *, escalated: bool = False):
    cheap = step_type in CHEAP_STEPS and not escalated
    model = SMALL if cheap else LARGE
    answer = model.invoke(task).content

    # Only the downgraded path needs proving; the frontier path is the baseline.
    if cheap and not grade(task, answer):
        # Escalate once. A second failure is a task problem, not a tier problem.
        return run_step(step_type, task, escalated=True)

    return {"answer": answer, "tier": "small" if cheap else "large"}

run_step("generate_tests", "Write pytest cases for parse_iso8601().")
run_step("architecture", "Choose between event sourcing and a CRUD store here.")
```

**Known Uses.** Multi-model pipelines in production coding platforms; sales and support pipelines assigning a slower, better model to drafting and a faster one to enrichment; teams distilling a narrow classifier out of a frontier model once the task stabilises.

**Related Patterns.** C2 (same mechanism, opposite intent: competence versus economics) · D1 (a hard dependency - without a reliable rubric, downgrading is unmeasurable) · D6 (traces indicate which steps can move down) · B7 (routing policy is set per bounded context) · D5 (cost caps and the router are the same budget conversation).

---

## 6. Mapping the relationships

The GoF closed its introductory chapter with a map of how patterns relate. Here is the transposition, in ten complementary views.

### 6.1 · Classification map

The 26 patterns positioned on the two axes. No edges: this is a bearing map, not a graph.

```mermaid
flowchart TB
  subgraph COG["A · Cognitive: produce a decision"]
    direction LR
    A1["A1 Reflex · intra"]
    A2["A2 ReAct · intra"]
    A3["A3 Planner-Executor · intra"]
    A4["A4 Decomposition · inter"]
    A5["A5 Reflection · intra"]
    A6["A6 Tree Search · inter"]
  end
  subgraph STR["B · Structural: compose context, tools, memory"]
    direction LR
    B1["B1 Augmented LLM · intra"]
    B2["B2 Tool-Skill · intra"]
    B3["B3 Tool Selection · intra"]
    B4["B4 Code-Action · intra"]
    B5["B5 Context Engineering · intra and inter"]
    B6["B6 Tiered Memory · intra"]
    B7["B7 Bounded Agent Context · inter"]
  end
  subgraph COL["C · Collaborative: divide the work"]
    direction LR
    C1["C1 Chaining · inter"]
    C2["C2 Routing · inter"]
    C3["C3 Parallelization · inter"]
    C4["C4 Orchestrator-Workers · inter"]
    C5["C5 Blackboard · inter"]
    C6["C6 Debate · inter"]
  end
  subgraph OPE["D · Operational: stay reliable and improve"]
    direction LR
    D1["D1 Verification · inter"]
    D2["D2 Guardrails · intra"]
    D3["D3 Human Checkpoint · intra"]
    D4["D4 Event-Driven · inter"]
    D5["D5 Durable Execution · intra"]
    D6["D6 Improvement · inter"]
    D7["D7 Model Routing · inter"]
  end
```

### 6.2 · Master map

Overview of the structuring relationships. Three edge types:
`==>` **wraps** (the target surrounds the source) · `-->` **requires or feeds** · `-.->` **alternative or variant**.

```mermaid
flowchart TB
  subgraph NOY["Core"]
    B1["B1 Augmented LLM"] ==> A2["A2 ReAct"]
  end

  subgraph RES["Resources · family B"]
    B2["B2 Tool-Skill"]
    B3["B3 Tool Selection"]
    B4["B4 Code-Action"]
    B5["B5 Context"]
    B6["B6 Memory"]
    B7["B7 Bounded Agent Context"]
  end

  subgraph RAI["Reasoning · family A"]
    A1["A1 Reflex"]
    A3["A3 Planner-Executor"]
    A4["A4 Decomposition"]
    A5["A5 Reflection"]
    A6["A6 Tree Search"]
  end

  subgraph TOP["Topologies · family C"]
    C1["C1 Chaining"]
    C2["C2 Routing"]
    C3["C3 Parallelization"]
    C4["C4 Orchestrator-Workers"]
    C5["C5 Blackboard"]
    C6["C6 Debate"]
  end

  subgraph FIA["Reliability · family D"]
    D1["D1 Verification"]
    D2["D2 Guardrails"]
    D3["D3 Human Checkpoint"]
    D4["D4 Event-Driven"]
    D5["D5 Durable Execution"]
    D6["D6 Improvement"]
    D7["D7 Model Routing"]
  end

  B1 --> B2
  B2 --> B3
  B1 --> B6
  B6 --> B5
  A2 --> B5
  A2 --> D5
  B4 --> D2
  B2 -.-> B4

  A2 ==> D1
  D1 ==> D4
  D4 ==> D6
  D1 --> D3
  D3 --> D5
  D6 --> D1
  D2 --> D6
  D3 --> D6

  A3 -.-> A2
  A5 -.-> D1
  A5 -.-> C6
  A1 -.-> C2
  A4 --> C3
  A6 --> B5
  A6 --> D1

  A2 --> C1
  C1 -.-> C2
  C3 -.-> C4
  C4 -.-> C5
  C4 --> B5
  C4 --> D5
  C5 --> D5
  C6 -.-> D1

  D6 -.-> B2
  D6 -.-> B6
  D6 -.-> D7

  C4 ==> B7
  C5 ==> B7
  D7 --> D1
  D7 -.-> C2
  A6 -.-> C3
```

### 6.3 · Canonical loop stack

The most common composition in production: four nested loops, each wrapping the previous one. Human oversight is not a level but a cross-cutting concern, present in a different form at every floor.

```mermaid
flowchart TB
  subgraph L4["D6 · Improvement loop: traces, analysis, harness rewrite"]
    subgraph L3["D4 · Event-driven loop: the event replaces human invocation"]
      subgraph L2["D1 · Verification loop: criterion, failure reason, retry"]
        subgraph L1["A2 · Agent loop: model, tool, observation"]
          B1["B1 · Augmented LLM"]
        end
      end
    end
  end

  D3["D3 · Human checkpoint (cross-cutting)"]
  D3 -.->|"before sensitive actions"| L1
  D3 -.->|"human as grader"| L2
  D3 -.->|"approval before delivery"| L3
  D3 -.->|"review of harness changes"| L4
```

| Level | What it automates | What failure becomes |
|---|---|---|
| A2 | the work | an error delivered |
| D1 | the correction | one more attempt |
| D4 | the trigger | a silent error if nothing observes |
| D6 | the improvement | an input |

### 6.4 · Hard dependencies

Edge `X → Y`: adopting X without Y produces a known failure. These are not recommendations.

```mermaid
flowchart LR
  A2["A2 ReAct"] -->|"or context degrades"| B5["B5 Context"]
  A2 -->|"or cost and termination unbounded"| D5["D5 Durable Execution"]
  A6["A6 Tree Search"] -->|"or branches contaminate each other"| B5
  B4["B4 Code-Action"] -->|"or arbitrary execution"| D2["D2 Guardrails"]
  D3["D3 Human Checkpoint"] -->|"or state does not survive the wait"| D5
  C4["C4 Orchestrator-Workers"] -->|"or cost and loops unbounded"| D5
  C5["C5 Blackboard"] -->|"or divergence"| D5
  C4 -->|"or context saturates"| B5
  D4["D4 Event-Driven"] -->|"an unwitnessed agent needs hard limits"| D2
  D4 -->|"or duplicated effects"| IDEM["Idempotency, part of D5"]
  D4 -->|"strict prerequisite: quality already measured"| D1["D1 Verification"]
  D6["D6 Improvement"] -->|"or no labelled failures"| D1
  D7["D7 Model Routing"] -->|"without a reliable rubric, silent downgrade"| D1
  D6 -->|"or nothing to analyze"| OBS["Observability, span tracing"]
  B3["B3 Tool Selection"] -->|"or silent retrieval misses"| EVAL["Recall evaluation"]
```

### 6.5 · Mutual alternatives

Each group is a design choice, not a gradation. Read the diagram as a decision tree.

```mermaid
flowchart TD
  Q1{"Must the plan be auditable or approved before any action?"}
  Q1 -->|"yes"| A3["A3 Planner-Executor"]
  Q1 -->|"no, steps emerge along the way"| A2["A2 ReAct"]

  Q2{"Is the defect you are hunting mechanically verifiable?"}
  Q2 -->|"yes: tests, schema, links"| D1["D1 Deterministic verification"]
  Q2 -->|"no, and stakes are high"| C6["C6 Debate or actor-critic"]
  Q2 -->|"no, moderate stakes"| A5["A5 Reflection"]

  Q3{"Does the single agent saturate on a measured dimension?"}
  Q3 -->|"no"| REST["Stay on B1 then A2"]
  Q3 -->|"yes, subtasks known in advance"| C1["C1 Chaining"]
  Q3 -->|"yes, subtasks determined by the input"| C4["C4 Orchestrator-Workers"]
  Q3 -->|"yes, emergent order of contribution"| C5["C5 Blackboard"]

  Q4{"How does the action express itself?"}
  Q4 -->|"discrete, bounded calls"| B2["B2 Tool-Skill"]
  Q4 -->|"data volumes or heavy combinatorics"| B4["B4 Code-Action"]

  Q6{"Which harness abstraction does the task justify?"}
  Q6 -->|"narrow linear task"| ABS1["C1 Chains"]
  Q6 -->|"branching, retries, explicit state"| ABS2["C4 / C5 Graphs"]
  Q6 -->|"precision and verifiability critical"| ABS3["B4 Code harness"]

  Q5{"What kind of memory does the need call for?"}
  Q5 -->|"document corpus"| SEM["B6 semantic, RAG"]
  Q5 -->|"entities and relations"| GRA["B6 relational, GraphRAG"]
  Q5 -->|"the agent's own past failures"| EXP["B6 experiential, feeds D6"]
```

### 6.6 · The improvement circuit

What D6 consumes and what it rewrites. This is the view that justifies investing in observability: without the four sources on the left, the analysis has nothing to work on.

```mermaid
flowchart LR
  A2["A2 · tool paths, turns consumed"] --> TR[("Traces")]
  D1["D1 · failures labelled by reason"] --> TR
  D2["D2 · policy blocks"] --> TR
  D3["D3 · human corrections, richest signal"] --> TR
  DER["Behavioural drift · tools and strategies"] --> TR

  TR --> D6["D6 · analysis agent"]
  D6 --> SEUIL{"Recurring across several independent traces?"}
  SEUIL -->|"no"| RIEN["No action"]
  SEUIL -->|"yes"| REV["Human review"]

  REV --> PR["System prompt"]
  REV --> B2["B2 · tool descriptions"]
  REV --> GRI["D1 · rubrics"]
  REV --> B6["B6 · memory and skills"]
  REV --> D7["D7 · routing policy"]
  REV -.->|"if volume justifies it"| FT["Reinforcement fine-tuning"]
```

### 6.7 · Adoption path

Recommended order. The gate in the middle is the most important one in the catalog: most systems never need to pass through it.

```mermaid
flowchart LR
  S1["B1 · Augmented LLM"] --> S2["A2 · ReAct"]
  S2 --> S3["B2 and B5 · tools and context"]
  S3 --> S4["D2 · guardrails"]
  S4 --> S5["D1 · verification"]
  S5 --> S6["D3 · human checkpoint"]
  S6 --> G{"Does the single agent saturate on a measured metric?"}
  G -->|"no, the common case"| FIN["Stop here and industrialize"]
  G -->|"yes"| S7["C1, C2 or C4 depending on subtask nature"]
  S7 --> S8["D5 · durable execution"]
  S8 --> S9["D4 · event-driven trigger"]
  S9 --> S10["D6 · improvement loop"]
```

*Passing that gate too early is the catalog's costliest anti-pattern: premature multi-agent multiplies the failure surface before the single agent's quality is even known.*

---

### 6.8 · Harness generations

Three successive paradigms, each reflecting a deeper understanding of how to constrain non-deterministic intelligence. Read it as a choice of abstraction, not as a ladder of progress: chains are still the right answer for a large share of production work.

```mermaid
flowchart LR
  G1["<b>Gen. 1 · Chains</b> - C1<br/>Linear choreography of prompts.<br/>Brittle: one upstream error derails everything.<br/>Lowest latency and cost."]
  G2["<b>Gen. 2 · Graphs</b> - C4 / C5<br/>Explicit, declarative control flow.<br/>Branching, retries, state, validation.<br/>Bounded automation, rigid at the edges."]
  G3["<b>Gen. 3 · Code</b> - B4<br/>Code as the medium of reasoning.<br/>Binary feedback from execution.<br/>Highest cost, strongest guarantees."]
  G1 --> G2 --> G3
```

*Not a ladder of progress - a choice of abstraction.*

### 6.9 · Cost of abstraction

Selecting the right abstraction is an engineering trade-off across task complexity, reliability requirements, explainability, latency and cost. The operative principle is simple: use the least complex system that reliably solves the problem.

| Abstraction | Suited to | Cost & latency | Guarantees |
|---|---|---|---|
| **Chains (C1)** | Narrow linear tasks; a single pass or a short sequence of prompts | Lowest - minimal model calls, no orchestration layer, no state management | Weak |
| **Graphs (C4, C5)** | Conditional branching, retries, tool invocation, explicit state transitions | Intermediate - orchestration layer, multiple model calls per run | Moderate |
| **Code harness (B4)** | Domains where precision, verification and recoverability are critical; outputs that can be tested, compiled, simulated or formally validated | Highest - iterative reasoning loops, external execution, validation cycles | Strongest |

Strong engineering organisations do not win by maximising architectural sophistication. They win by optimising capability per dollar - which is why the over-engineered harness is now an anti-pattern in this catalog.

### 6.10 · Enterprise governance tiers

The adoption path above answers "in what order". This view answers the question that follows it in every architecture review: with what evidence before advancing. Each tier conditions the next; the patterns of this catalog map onto them directly, and skipping a tier is how organisations acquire regulatory exposure faster than capability.

```mermaid
flowchart LR
  P1["<b>Tier 1 · Foundation</b><br/><i>Controlled intelligence</i><br/>D2 Guardrails · B7 Bounded context<br/>D1 Reasoning transparency<br/>D6 Observability"]
  P2["<b>Tier 2 · Workflow</b><br/><i>Structured autonomy</i><br/>C1 · C2 · C3 · C4<br/>D1 Verification · D3 Checkpoint<br/>D7 Model routing"]
  P3["<b>Tier 3 · Autonomous</b><br/><i>Dynamic intelligence</i><br/>A3 / A6 goal-driven planning<br/>C5 · C6 multi-agent collaboration<br/>D6 adaptive learning"]
  P1 -->|"proven before advancing"| P2
  P2 -->|"proven before advancing"| P3
```

## 7. Anti-patterns

The GoF catalogued none; operational experience with agents makes them unavoidable.

| Anti-pattern | Description | Corrective |
|---|---|---|
| **Premature multi-agent** | Adopting C4 or C5 before measuring the single agent's ceiling. | B1 then A2, with an evaluation set; escalate only on measured saturation. |
| **Monolithic agent** | One 4,000-word prompt, 60 tools, every use case. | C2 Routing + B3. |
| **Over-engineered planning** | A 30-step plan built on incomplete information, executed without replanning. | A2, or A3 with replanning on every failure. |
| **Circular verification loop** | The verifier cannot tell good from bad; the loop adds cost, not quality. | Deterministic verifier, or C6, or D3. |
| **No observability** | No usable traces; D6 impossible and diagnosis blind. | Span tracing from day one. |
| **Guardrails in the prompt** | Security resting on instructions addressed to the model. | D2: validation and authorization in code. |
| **Blind sub-agents** | Parallel agents unaware of one another's implicit decisions; contradictory output. | Explicit shared context, or single-threaded writes. |
| **Memory without forgetting** | Everything is remembered, nothing corrected; errors become permanent. | Write and expiry policy defined before the read policy. |
| **Rubber-stamp approval** | Human approval rate near 100%: the gate filters nothing. | Automate or relocate the gate by cost of undoing. |
| **Context stuffing** | Injecting every plausible document, log and tool result into the prompt on the assumption that more is better. | Strict relevance thresholds: below a confidence interval, drop the chunk rather than stuff it. See B5, selection. |
| **Stale data loops** | Reusing historical context - user state, system configuration - with no mechanism to validate that it is still true. | Timestamp-aware metadata filtering; event-driven invalidation of stale embeddings. See B5, expiration. |
| **Generic retrieval** | One RAG pipeline for every agent, regardless of the workflow it serves. | Domain-specific query rewriting before retrieval; the same corpus must yield different contexts per agent role. |
| **Implicit / explicit mismatch** | Misalignment between what the system knows about the user and what the user is asking right now. | A structured template that strictly separates system context, user context and the immediate task instruction. |
| **Silent quality degradation** | Latency and error rate stay flat while user-facing quality decays. No alert fires. | Observe decision quality, not only infrastructure health; monitor drift in tool and strategy mix. See D6. |
| **Retry amplification** | An evaluation loop that re-runs on subjective judgment, unbounded - rising latency, amplified upstream load, unpredictable execution. | Latency budgets, iteration limits, confidence thresholds, convergence detection. See D5. |
| **Over-engineered harness** | Adopting graphs or a code harness where a chain sufficed; the abstraction raises cost and latency faster than it improves the outcome. | The least complex system that reliably solves the problem. See the abstraction-cost view in the mapping section. |

---

## 8. Sources

**Books**
- Albada, M. *Building Applications with AI Agents: Designing and Implementing Multiagent Systems*. O'Reilly, 2025. Agent types (ch. 1), tools (ch. 4), orchestration and topologies (ch. 5), memory (ch. 6), learning (ch. 7), multi-agent coordination, measurement, security. Code repository: `github.com/michaelalbada/BuildingApplicationsWithAIAgents`.
- Gamma, Helm, Johnson, Vlissides. *Design Patterns*. Addison-Wesley, 1994. Entry format and the two-axis classification principle.

**Vendor publications**
- Anthropic. *Building Effective Agents*, 2024. Augmented LLM, five workflow patterns, autonomous loop.
- Ng, A. *Agentic Design Patterns*, The Batch / DeepLearning.AI, 2024. Reflection, Tool Use, Planning, Multi-Agent Collaboration.
- LangChain. *The Art of Loop Engineering* (S. Runkle, June 2026), after swyx, "loopcraft". The four-loop stack, cross-cutting human oversight, associated primitives.
- LangChain. *Agent Middleware* and *Multi-agent guide*. `create_agent`, middleware hooks; supervisor, hierarchical, network, handoff.

**Literature**
- Yao et al., *ReAct* (2022) · Yao et al., *Tree of Thoughts* (2023) · Shinn et al., *Reflexion* (2023) · Du et al., *Multi-Agent Debate* (2023) · Wang et al., *CodeAct* (2024).
- Multi-agent topology taxonomies (chain / star / mesh) and two-axis frameworks (cognitive function × execution topology), arXiv 2025–2026.

---

**Additions - 2026 revision**

**Books**

- Ozdemir, S. Building Agentic AI: Workflows, Fine-Tuning, Optimization, and Deployment. Pearson / Jon Krohn AI Signature Series, 2026. Workflow versus agent (ch. 4), four-category agent evaluation, self-written memory and non-parametric learning, multi-agent systems as a microservice architecture, fine-tuning and production optimisation (ch. 8–9).

**Vendor publications**

- Google. The New SDLC with Vibe Coding: From ad-hoc prompting to Agentic Engineering - Osmani, Saboo, Kartakis, May 2026. Harness engineering, six context types, static versus dynamic context, Agent Skills and progressive disclosure, the factory model, conductor versus orchestrator, the 80% problem, CapEx/OpEx economics, intelligent model routing.

**Literature**

- InfoQ eMag #125, Agentic AI Architecture, July 2026. Rao (decision decomposition, agentic failure modes, decision-quality observability, bounded autonomy) · Ramgopal, LinkedIn (chains to graphs to code, abstraction selection, capability per dollar) · Polak, Confluent (context engine, four-stage lifecycle, tiered memory, context anti-patterns) · Natarajan & Ponnusamy (three-tier enterprise progression, sector variants) · Gancarz (bounded contexts, agent security and permissions, observability pillars).
- Liu, N. F. et al., Lost in the Middle (Stanford, 2023) - the U-shaped accuracy curve against position in the context window. · Clark, A. & Chalmers, D., The Extended Mind (1998) - conceptual basis for non-parametric memory. · METR, Uplift Update (February 2026) - the 19% figure. · Google & MIT, multi-agent scaling framework - the optimal coordination strategy is task-dependent. · Pavey, C. (Auth0) - capability-scoped permissions and task-scoped credentials for agents.

*This catalog is a design instrument rather than a prescription. As with the GoF, what matters is less the number of patterns applied than the ability to name the problem you have, and to find, often, that B1 and A2 are enough.*
