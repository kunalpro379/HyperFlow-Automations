"""EnvironmentContext: surface the working environment and project docs to the model.

Before each user turn an internal ``ContextInjector`` re-surfaces a small block: the platform and
current date (the date is why this is injected rather than baked into the system prompt — a value
that changes each turn would bust the cached system-prompt prefix, whereas an injection lands
after it and leaves the cache warm), the working directory, the contents of the project's
``AGENTS.md``, and links to other ``AGENTS.md`` / ``README.md`` files found a couple of levels down
(links, not contents, so the block stays small — the agent reads them on demand).

Everything is read through the agent's ``sandbox`` seam (the same one the file tools use), so it works
against a local, Docker, or SSH sandbox. Discovery (the directory walk and cwd) is done once and
memoized per agent; only the date is recomputed each turn, so the per-turn cost is negligible.
"""

from __future__ import annotations

from datetime import date
from typing import TYPE_CHECKING, Any

from strands.plugins import Plugin
from strands.vended_plugins.context_injector import ContextInjector, InjectionContext

from strands_harness.sandbox import _SandboxShell, _shell_of

if TYPE_CHECKING:
    from strands import Agent

_DEFAULT_NAME = "strands:environment"

# How many directory levels below the working directory to scan for nearby AGENTS.md / README.md.
_DISCOVERY_DEPTH = 2

# AGENTS.md is injected in full up to this size; longer files are truncated with a marker so a large
# doc can't dominate every turn's context (the agent can still ``read`` the whole file).
_AGENTS_MD_CAP = 16_000

# Directories skipped during discovery: dependency/build/VCS trees that hold no project AGENTS.md and
# would make the walk slow and the link list noisy. Hidden directories (``.`` prefix) are skipped too.
_SKIP_DIRS = frozenset({"node_modules", "dist", "build", "target", "__pycache__", "venv", "site-packages", "vendor"})

# Filenames collected during discovery and surfaced as nearby links.
_DISCOVERED_FILES = ("AGENTS.md", "README.md")

# Platform probe for a PowerShell sandbox: ``$IsLinux``/``$IsMacOS`` are unset ($null) on Windows PowerShell 5.1.
_PWSH_PLATFORM_PROBE = "if ($IsLinux -or $IsMacOS) { uname -s } else { 'Windows' }"


class EnvironmentContext(Plugin):
    """Injects working-environment and project-doc context before each user turn.

    Reads through the agent's ``sandbox``, so it honors whatever sandbox the agent runs against.
    Sharing one instance across agents is safe: the captured agent and memoized discovery are scoped
    per ``init_agent`` call, not stored on the plugin.

    Args:
        name: Plugin name, for logging and duplicate detection. Defaults to ``"strands:environment"``.
    """

    def __init__(self, *, name: str = _DEFAULT_NAME) -> None:
        self._name = name
        super().__init__()

    @property
    def name(self) -> str:
        return self._name

    def init_agent(self, agent: Agent) -> None:
        """Register the environment-context injector, scoped to this agent."""
        memo: dict[str, Any] = {}

        async def render(_context: InjectionContext) -> str | None:
            return await _render(agent, memo)

        ContextInjector(render, name=f"{self._name}:injector", trigger="userTurn").init_agent(agent)


async def _render(agent: Agent, memo: dict[str, Any]) -> str | None:
    if "gathered" not in memo:
        memo["gathered"] = await _gather(agent)
    platform, cwd, shell, agents_md, other_agents, readmes = memo["gathered"]

    env = []
    if platform:
        env.append(f"Platform: {platform}")
    if shell == "powershell":
        env.append("Shell: PowerShell (the shell tool runs commands in it, not sh)")
    env.append(f"Date: {date.today().isoformat()}")
    if cwd:
        env.append(f"Working directory: {cwd}")
    sections = ["<environment>\n" + "\n".join(env) + "\n</environment>"]
    if agents_md:
        sections.append(f"<AGENTS.md>\n{agents_md}\n</AGENTS.md>")
    if other_agents:
        sections.append("Other AGENTS.md files nearby (read as needed): " + ", ".join(other_agents))
    if readmes:
        sections.append("README files nearby (read as needed): " + ", ".join(readmes))

    return "<system-reminder>\n" + "\n\n".join(sections) + "\n</system-reminder>"


async def _gather(
    agent: Agent,
) -> tuple[str | None, str | None, _SandboxShell | None, str | None, list[str], list[str]]:
    """The one-time, memoized part: platform, working directory, cwd ``AGENTS.md``, and nearby links.

    Platform and cwd are read from the sandbox (via ``uname`` and ``$PWD``), not the host process, so they
    describe where the agent actually runs — a Docker or SSH sandbox, not the machine hosting it.
    """
    try:
        sandbox = agent.sandbox
    except Exception:
        # Defensive: normally a default local sandbox is present, but if the getter has none to fall
        # back to, still surface the date block without probing the environment.
        return None, None, None, None, [], []
    # ``uname`` does not exist in Windows PowerShell; pwsh 7 also runs on Linux and macOS, where it does.
    try:
        shell: _SandboxShell | None = await _shell_of(sandbox)
    except Exception:
        shell = None
    platform = await _probe(sandbox, _PWSH_PLATFORM_PROBE if shell == "powershell" else "uname -s")
    # ``echo "$PWD"`` prints a bare path in both sh and PowerShell; PowerShell's ``pwd`` prints a table.
    cwd = await _probe(sandbox, 'echo "$PWD"')
    agents_md = await _read_text(sandbox, "AGENTS.md")
    found = await _discover(sandbox)
    # The working-directory AGENTS.md is shown in full above; keep only the nested ones as links.
    other_agents = [p for p in found["AGENTS.md"] if p != "AGENTS.md"]
    return platform, cwd, shell, agents_md, other_agents, found["README.md"]


async def _probe(sandbox: Any, command: str) -> str | None:
    """Run a one-line probe command in the sandbox; return its first stdout line, or ``None``."""
    try:
        result = await sandbox.execute(command)
    except Exception:
        return None
    if result.exit_code == 0 and result.stdout.strip():
        return result.stdout.strip().splitlines()[0]
    return None


async def _read_text(sandbox: Any, path: str) -> str | None:
    try:
        text = await sandbox.read_text(path)
    except Exception:
        return None
    if len(text) > _AGENTS_MD_CAP:
        return text[:_AGENTS_MD_CAP] + "\n… (truncated — read the full file if you need the rest)"
    return text


async def _discover(sandbox: Any) -> dict[str, list[str]]:
    """Walk up to ``_DISCOVERY_DEPTH`` levels from the working directory, collecting the paths of each
    ``_DISCOVERED_FILES`` name (skipping dependency/build/hidden directories)."""
    found: dict[str, list[str]] = {name: [] for name in _DISCOVERED_FILES}

    async def visit(rel: str, depth: int) -> None:
        try:
            entries = await sandbox.list_files(rel or ".")
        except Exception:
            return
        for entry in entries:
            path = f"{rel}/{entry.name}" if rel else entry.name
            if entry.is_dir:
                if depth < _DISCOVERY_DEPTH and entry.name not in _SKIP_DIRS and not entry.name.startswith("."):
                    await visit(path, depth + 1)
            elif entry.name in found:
                found[entry.name].append(path)

    await visit("", 0)
    return found"""Todos: a structured task list the agent maintains for multi-step work.

A single ``todo_write`` tool writes the current list to agent state; an internal
``ContextInjector`` re-surfaces that list to the model before each call so it keeps the plan
in view.

Re-surfacing goes through ``ContextInjector`` rather than editing ``agent.messages`` from a hook.
The list changes on every ``todo_write`` call, and the injector shows the model only the latest
copy, never a stack of stale reminders, which is exactly what a constantly-changing task list
wants. It also happens to be symmetric across both SDKs.

The injector fires on ``everyTurn``, not ``userTurn``: the agent updates the list mid-loop via
``todo_write``, so it should see the refreshed list on the next model call within the same
invocation, not only at the start of the next user turn.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Literal

from strands.plugins import Plugin
from strands.tools.decorator import tool
from strands.types.tools import ToolContext
from strands.vended_plugins.context_injector import ContextInjector, InjectionContext
from typing_extensions import TypedDict, deprecated

if TYPE_CHECKING:
    from strands import Agent

_STATE_KEY = "todos"
_DEFAULT_NAME = "strands:todos"


class TodoItem(TypedDict):
    """One entry in the task list."""

    content: str
    activeForm: str
    status: Literal["pending", "in_progress", "completed"]


def _todo_line(todo: TodoItem) -> str:
    status = todo.get("status", "pending")
    label = todo["activeForm"] if status == "in_progress" and todo.get("activeForm") else todo.get("content", "")
    return f"  [{status}] {label}"


def _render_list(todos: list[TodoItem]) -> str:
    return "\n".join(_todo_line(t) for t in todos)


# Repeated as a string literal below because PEP 702 checkers only honor @deprecated when its
# argument is a literal. The test pins the two copies to each other.
_DEPRECATION_MESSAGE = (
    "The todos built-in plugin is deprecated in the harness and will be removed in a later minor "
    "release. It now ships in the SDK as strands.vended_plugins.todos.Todos — construct it "
    "yourself and pass plugins=[Todos()]. Tracked in "
    "https://github.com/strands-agents/harness-sdk/issues/5279."
)


@deprecated(
    "The todos built-in plugin is deprecated in the harness and will be removed in a later minor "
    "release. It now ships in the SDK as strands.vended_plugins.todos.Todos — construct it "
    "yourself and pass plugins=[Todos()]. Tracked in "
    "https://github.com/strands-agents/harness-sdk/issues/5279.",
    # UserWarning, not the default DeprecationWarning: ``builtin_plugins=["todos"]`` has the
    # harness construct this plugin, so a DeprecationWarning is attributed to strands_harness and
    # Python's default filter hides it before the user ever sees it.
    category=UserWarning,
)
class Todos(Plugin):
    """Gives the agent a ``todo_write`` tool and keeps the current list in view.

    The tool persists the list to ``agent.state`` under ``state_key``; before each model call
    the plugin re-surfaces the list as a ``<system-reminder>``, and the model sees only the latest
    one. Sharing one instance across agents is safe: state is per-agent.

    Deprecated in the harness; use :class:`strands.vended_plugins.todos.Todos` instead. See
    https://github.com/strands-agents/harness-sdk/issues/5279.

    Args:
        name: Plugin name, for logging and duplicate detection. Defaults to ``"strands:todos"``.
        state_key: Agent-state key the list is stored under. Defaults to ``"todos"``.
    """

    def __init__(self, *, name: str = _DEFAULT_NAME, state_key: str = _STATE_KEY) -> None:
        self._name = name
        self._state_key = state_key
        super().__init__()

    @property
    def name(self) -> str:
        return self._name

    def init_agent(self, agent: Agent) -> None:
        """Register the re-surfacing injector. The ``todo_write`` tool is auto-registered."""
        ContextInjector(
            self._render_reminder,
            name=f"{self._name}:injector",
            trigger="everyTurn",
        ).init_agent(agent)

    def _render_reminder(self, context: InjectionContext) -> str | None:
        todos = context.state.get(self._state_key)
        if not todos:
            return None
        return (
            "<system-reminder>\nYour current todo list:\n"
            f"{_render_list(todos)}\n"
            "Keep it up to date with todo_write as you work.\n</system-reminder>"
        )

    @tool(name="todo_write", context="tool_context")
    def todo_write(self, todos: list[TodoItem], tool_context: ToolContext) -> str:
        """Create and maintain a structured task list for the current session.

        Use proactively for multi-step work (roughly 3+ distinct steps). Keep exactly one item
        ``in_progress`` at a time, and update status as you go rather than batching. The current
        list is re-surfaced to you before each step, so you do not need to restate it. Pass an
        empty list to clear it when the work is done.

        Args:
            todos: The full updated list. Each item has ``content`` (the task, imperative:
                "Run tests"), ``activeForm`` (present continuous, shown while in progress:
                "Running tests"), and ``status`` (``pending``, ``in_progress``, ``completed``).
            tool_context: Injected by the framework. Not user-facing.
        """
        if not todos:
            tool_context.agent.state.delete(self._state_key)
            return "Todo list cleared"
        tool_context.agent.state.set(self._state_key, todos)
        remaining = sum(1 for t in todos if t.get("status") != "completed")
        return f"{remaining} todos remaining\n{_render_list(todos)}""""``programmatic_tool_caller``: let the agent orchestrate its other tools with Python code.

The model calls this tool with a ``code`` string; the code runs in a `Monty <https://github.com/pydantic/monty>`_
sandbox with every other registered tool exposed as an ``async`` function, so the model can chain, loop
over, filter, and parallelize tool calls in a single turn instead of one tool call per model round-trip.
Only text the code sends to ``print()`` is returned to the model; a tool's return value stays in the
code's local scope unless printed, which keeps large intermediate payloads out of the context window.

Security posture: Monty is a Python interpreter written in Rust whose VM implements no host operations
-- no filesystem, environment, network, FFI, or process access exists in the bytecode, and the
interpreter runs in a separate worker process with memory/time/recursion limits enforced by the VM.
The only way out of the sandbox is the tool functions handed in here, so the sandbox reaches exactly
what the agent's own tools reach. This is a language-level sandbox, not an OS-level one; for an OS
boundary around the *tools*, run the agent under a Docker/SSH sandbox.

Interventions apply to the tool calls the code makes: inner calls run through the agent's normal
executor with the parent call's ``invocation_state``, so an autonomous policy (Cedar, a natural-language
risk policy) that denies a call blocks it and the code sees a catchable ``RuntimeError``. Interrupt-based
human approval cannot prompt from inside a direct call, so a call gated that way raises a catchable error
instead of pausing.
"""

from __future__ import annotations

import asyncio
import contextlib
import json
import logging
import random
import re
import weakref
from collections.abc import Awaitable, Callable
from typing import Any

from pydantic_monty import AsyncMonty, MontyError, MontyRuntimeError, MontySyntaxError
from strands.tools.decorator import tool
from strands.tools.executors._executor import ToolExecutor
from strands.types._events import ToolInterruptEvent
from strands.types.tools import ToolContext, ToolResult, ToolUse

logger = logging.getLogger(__name__)

# Enforced by the Monty VM. Duration counts interpreter time only (the clock pauses while a tool call
# is in flight), so it bounds runaway guest code without penalizing slow tools; the wall clock is
# bounded separately by ``timeout``. Suspensions are host round trips: a sequentially awaited tool
# call costs two, a gathered one about one, so this is roughly 500 sequential calls per run.
_LIMITS = {"max_duration_secs": 60.0, "max_memory": 256 * 1024 * 1024, "max_suspensions": 1_000}

# Inner tool calls in flight at once per run: ``asyncio.gather`` over a big list must not fan out
# unbounded against the same agent (a model turn is naturally bounded by its handful of tool_use blocks).
_MAX_CONCURRENT_TOOL_CALLS = 10

# Every caller made by this module; none is ever exposed to another's code (no nested runs).
_INSTANCES: weakref.WeakSet[Any] = weakref.WeakSet()

_USER_CODE_FILENAME = "<programmatic_tool_caller>"

# Cap on the text returned to the model; a runaway ``print`` should not blow up the context window.
_MAX_OUTPUT_CHARS = 200_000

# Wall-clock ceiling for a run, tool calls included.
_DEFAULT_TIMEOUT = 900.0
_CANCEL_POLL_INTERVAL = 0.05


class _Cancelled(Exception):
    """Raised when the parent's cancel signal fires mid-execution (distinct from an external cancel)."""


async def _poll_cancel(cancel_signal: Any) -> None:
    while not cancel_signal.is_set():
        await asyncio.sleep(_CANCEL_POLL_INTERVAL)


async def _await_bounded(coro: Awaitable[Any], timeout: float | None, cancel_signal: Any) -> None:
    """Await ``coro`` until it finishes, ``timeout`` elapses, or ``cancel_signal`` fires; on the latter
    two the coroutine is cancelled (unwinding any in-flight tool ``await``) before raising."""
    task = asyncio.ensure_future(coro)
    watch = asyncio.ensure_future(_poll_cancel(cancel_signal)) if cancel_signal is not None else None
    waiters = {task} | ({watch} if watch is not None else set())
    try:
        done, _ = await asyncio.wait(waiters, timeout=timeout, return_when=asyncio.FIRST_COMPLETED)
        if task in done:
            task.result()
            return
        task.cancel()
        with contextlib.suppress(asyncio.CancelledError):
            await task
        if watch is not None and watch in done:
            raise _Cancelled
        raise asyncio.TimeoutError
    finally:
        # asyncio.wait leaves its children running if the wait itself is cancelled; cancel both so an
        # external cancel can't orphan the user coroutine (which could keep issuing tool calls detached).
        for pending in (task, watch):
            if pending is not None and not pending.done():
                pending.cancel()
                with contextlib.suppress(asyncio.CancelledError):
                    await pending


DEFAULT_PROGRAMMATIC_TOOL_CALLER_DESCRIPTION = (
    "Execute Python code that orchestrates the agent's other tools, each exposed as an async function "
    'taking keyword arguments -- always `await` them, e.g. `result = await read(path="/etc/hosts")`. '
    "The code runs in an async context, so `await` and `asyncio.gather(...)` work without boilerplate. "
    "A tool result that is structured content or JSON text (an object or array) arrives parsed, as a "
    "dict/list; anything else arrives as a string. A tool that fails raises RuntimeError, which you can "
    "catch. "
    "Only text sent to `print()` is returned to you: a tool's return value stays in the code's local "
    "scope unless you print it. A tool whose name is not a valid Python identifier (for example "
    "`fetch-url` or `ns.fetch`) is also available with those characters replaced by underscores "
    "(`fetch_url`, `ns_fetch`). The code runs in a sandboxed Python subset: `asyncio`, `json`, `re`, "
    "`math`, `datetime`, `collections`, `itertools`, `functools`, `dataclasses`, `typing`, `base64` "
    "are importable; filesystem, network, and subprocess access do not exist -- use the agent's tools "
    "for those. Generators (`yield`), class inheritance, `match`, and `del` are not supported. Use this "
    "to chain, loop over, filter, or parallelize tool calls in a single turn instead of one tool call "
    "per model round-trip, keeping large intermediate results out of the conversation."
)


def _error_result(message: str) -> dict[str, Any]:
    return {"status": "error", "content": [{"text": message}]}


def _unwrap_result(tool_name: str, result: Any) -> Any:
    """Turn a tool result into the value the code receives.

    An error result is raised as a ``RuntimeError`` so it propagates like a normal exception in the
    code. Structured data (an MCP ``structuredContent``, a ``json`` block, or a lone text block that is
    a JSON object/array) is returned as data so the code can index into it; otherwise the ``text``
    blocks are joined into one string.
    """
    if not isinstance(result, dict):
        return result

    blocks = [block for block in (result.get("content") or []) if isinstance(block, dict)]
    if result.get("status") == "error":
        raise RuntimeError(f"Tool '{tool_name}' error: {_join_text(blocks) or 'Unknown error'}")

    if result.get("structuredContent") is not None:
        return result["structuredContent"]
    if len(blocks) == 1 and "json" in blocks[0]:
        return blocks[0]["json"]
    text = _join_text(blocks)
    if len(blocks) == 1 and text[:1] in "[{":
        with contextlib.suppress(ValueError):
            return json.loads(text)
    return text


def _join_text(blocks: list[dict[str, Any]]) -> str:
    parts = []
    for block in blocks:
        if "text" in block:
            parts.append(block["text"])
        elif "json" in block:
            parts.append(json.dumps(block["json"]))
    return "\n".join(parts)


async def _execute_tool(tool_context: ToolContext, tool_name: str, tool_input: dict[str, Any]) -> Any:
    """Run an inner tool call through the agent's executor, the way ``agent.tool.<name>`` does, but
    async and with the parent call's ``invocation_state`` rather than the guest's kwargs (which is where
    a Cedar principal resolver reads from). Nothing is recorded in the message history."""
    agent = tool_context.agent
    tool_use: ToolUse = {
        "toolUseId": f"tooluse_{tool_name}_{random.randint(100000000, 999999999)}",
        "name": tool_name,
        "input": tool_input,
    }
    tool_results: list[ToolResult] = []
    # A copy, so an inner call cannot change the parent's invocation state.
    invocation_state = {**tool_context.invocation_state}
    try:
        async for event in ToolExecutor._stream(agent, tool_use, tool_results, invocation_state):
            if isinstance(event, ToolInterruptEvent):
                agent._interrupt_state.deactivate()
                raise RuntimeError(
                    f"Tool '{tool_name}' needs approval, which programmatic_tool_caller cannot prompt for; "
                    "call it as a normal tool call instead."
                )
    except RuntimeError:
        raise
    except Exception as error:
        raise RuntimeError(f"Failed to execute tool '{tool_name}': {error}") from error
    if not tool_results:
        raise RuntimeError(f"Tool '{tool_name}' produced no result.")
    return _unwrap_result(tool_name, tool_results[0])


def _make_async_tool_function(
    tool_context: ToolContext, tool_name: str, semaphore: asyncio.Semaphore
) -> Callable[..., Awaitable[Any]]:
    """Wrap a tool as an ``async`` host function taking keyword arguments only."""

    async def tool_function(*args: Any, **kwargs: Any) -> Any:
        if args:
            raise TypeError(f"{tool_name}() takes keyword arguments only, e.g. {tool_name}(key=value)")
        async with semaphore:
            return await _execute_tool(tool_context, tool_name, kwargs)

    return tool_function


def _resolve_available_tools(agent: Any, allowed_tools: list[str] | None) -> set[str]:
    """Determine which tools to expose to the code. No programmatic tool caller is ever exposed -- not
    this one, not another instance (two callers exposing each other would recurse). With
    ``allowed_tools`` set, the exposed set is the intersection with the registered tools (names not
    registered are ignored and logged, since a tool may be registered after the caller is created).
    """
    registered = {name for name, tool in agent.tool_registry.registry.items() if tool not in _INSTANCES}
    if allowed_tools is None:
        return registered

    available = registered & set(allowed_tools)
    dropped = set(allowed_tools) - set(agent.tool_registry.registry)
    if dropped:
        logger.debug("dropped=<%s> | allowed_tools entries are not registered and were ignored", sorted(dropped))
    return available


def _build_external_lookup(available_tools: set[str], tool_context: ToolContext) -> dict[str, Any]:
    """The host functions handed to the sandbox: one per tool, plus an alias for each tool whose name
    is not a valid identifier (MCP servers commonly use ``-`` or ``.``): every non-word character
    becomes ``_``, matching how ``agent.tool.<name>`` resolves underscores to hyphens. An alias is
    skipped when it would shadow a real tool name or another tool's alias. The functions share one
    pool of concurrency slots per run."""
    semaphore = asyncio.Semaphore(_MAX_CONCURRENT_TOOL_CALLS)
    lookup: dict[str, Any] = {
        name: _make_async_tool_function(tool_context, name, semaphore) for name in available_tools
    }

    aliases: dict[str, str] = {}
    ambiguous: set[str] = set()
    for tool_name in sorted(available_tools):
        if tool_name.isidentifier():
            continue
        alias = re.sub(r"\W", "_", tool_name)
        if not alias.isidentifier():
            continue
        if alias in available_tools:
            logger.debug(
                "alias=<%s>, tool_name=<%s> | alias is taken by another tool, no alias injected", alias, tool_name
            )
            continue
        if alias in aliases:
            ambiguous.add(alias)
            continue
        aliases[alias] = tool_name

    for alias in ambiguous:
        del aliases[alias]
        logger.warning("alias=<%s> | multiple tools normalize to this name, no alias injected", alias)

    for alias, tool_name in aliases.items():
        lookup[alias] = lookup[tool_name]
    return lookup


class _Output:
    """Collects the code's ``print()`` output, capped at ``_MAX_OUTPUT_CHARS``."""

    def __init__(self) -> None:
        self.chunks: list[str] = []
        self.size = 0

    def __call__(self, stream: str, text: str) -> None:
        # Buffer one char past the cap so ``_cap`` still sees that the output overflowed.
        room = _MAX_OUTPUT_CHARS + 1 - self.size
        if room > 0:
            self.chunks.append(text[:room])
            self.size += len(text[:room])

    def text(self) -> str:
        return _cap("".join(self.chunks))

    def with_error(self, message: str) -> str:
        """The error message, preceded by whatever the code printed before failing. Both share the cap (a
        traceback can carry a huge exception message): the error keeps at least half, the output the rest."""
        raw = "".join(self.chunks)
        message_limit = max(_MAX_OUTPUT_CHARS - len(raw), _MAX_OUTPUT_CHARS // 2)
        message = _cap(message, message_limit)
        printed = _cap(raw, _MAX_OUTPUT_CHARS - min(len(message), message_limit))
        return f"{printed}\n\n{message}" if printed else message


def _cap(raw: str, limit: int = _MAX_OUTPUT_CHARS) -> str:
    if len(raw) <= limit:
        return raw.strip()
    return f"{raw[:limit].strip()}\n[output truncated at {limit} characters]"


async def _run_sandboxed(code: str, external_lookup: dict[str, Any], output: _Output) -> None:
    async with AsyncMonty() as pool:
        async with pool.checkout(script_name=_USER_CODE_FILENAME, limits=_LIMITS) as session:
            await session.feed_run(code, external_lookup=external_lookup, print_callback=output)


def make_programmatic_tool_caller(
    *,
    allowed_tools: list[str] | None = None,
    name: str = "programmatic_tool_caller",
    description: str = DEFAULT_PROGRAMMATIC_TOOL_CALLER_DESCRIPTION,
    timeout: float | None = _DEFAULT_TIMEOUT,
) -> Any:
    """Create a programmatic-tool-caller tool.

    The returned tool executes agent-authored Python code in a Monty sandbox in which the agent's
    other tools are exposed as ``async`` functions (``await tool_name(...)``). Only ``print()``
    output is returned.

    Args:
        allowed_tools: Registry names of the tools to expose to the code. ``None`` (the default)
            exposes every other registered tool. No programmatic tool caller is ever exposed,
            this one or another instance, even if named here.
        name: Tool name. Defaults to ``"programmatic_tool_caller"``.
        description: Tool description shown to the model.
        timeout: Wall-clock ceiling in seconds for a run, tool calls included, or ``None`` to
            disable it. Guest compute time is bounded separately by the sandbox (``_LIMITS``).

    Returns:
        A decorated tool that runs code with access to the agent's other tools.
    """
    resolved_allowed_tools = list(allowed_tools) if allowed_tools is not None else None

    @tool(name=name, description=description, context="tool_context")
    async def programmatic_tool_caller_tool(code: str, tool_context: ToolContext) -> dict[str, Any]:
        """Execute Python code with the agent's other tools as async functions.

        Args:
            code: Python code to execute. Use ``await tool_name(...)`` to call tools.
            tool_context: Injected by the framework. Not user-facing.

        Returns:
            A tool result whose text is the code's captured ``print()`` output on success, or the
            error/traceback on failure.
        """
        agent = tool_context.agent
        if agent is None:
            return _error_result("No agent available. The programmatic tool caller requires an agent context.")

        available_tools = _resolve_available_tools(agent, resolved_allowed_tools)
        external_lookup = _build_external_lookup(available_tools, tool_context)
        output = _Output()

        try:
            await _await_bounded(_run_sandboxed(code, external_lookup, output), timeout, tool_context.cancel_signal)
        except _Cancelled:
            return _error_result("Execution cancelled.")
        except asyncio.TimeoutError:
            return _error_result(output.with_error(f"Execution error: timed out after {timeout:g} seconds."))
        except MontySyntaxError as error:
            return _error_result(_cap(f"Syntax error:\n{error.display()}"))
        except MontyRuntimeError as error:
            return _error_result(output.with_error(f"Execution error:\n{error.display()}"))
        except MontyError as error:
            return _error_result(output.with_error(f"Execution error: {error}"))

        return {"status": "success", "content": [{"text": output.text() or "(no output)"}]}

    _INSTANCES.add(programmatic_tool_caller_tool)
    return programmatic_tool_caller_tool


programmatic_tool_caller = make_programmatic_tool_caller()
"""Default programmatic tool caller. Exposes every other registered tool.""""""The harness's default ``subagent`` tool: the SDK's vended subagent with a builder that rebuilds the
child through ``create_harness``."""

from __future__ import annotations

from collections.abc import Callable, Mapping
from typing import TYPE_CHECKING, Any

from strands.experimental.context_manager import ContextManager
from strands.multiagent import AgentSpec, Choice, Fixed
from strands.tools.mcp import MCPClient
from strands.tools.tools import AgentTool
from strands.vended_tools.subagent import make_subagent
from strands.vended_tools.subagent.types import GENERALIST

from strands_harness import defaults
from strands_harness.memory import resolve_memory

if TYPE_CHECKING:
    from strands import Agent

_DESCRIPTION = (
    "Delegate a self-contained task to a subagent that runs in its own context and returns a "
    "final report. Reach for this when a subtask would otherwise flood your context with "
    "intermediate work and you only need its conclusion. Do not poll for progress or redo its work."
)
_CONTEXT_MODES = ["none", "all", "no_tools"]


def build_default_subagent(
    build_agent: Callable[..., Agent],
    parent_config: dict[str, Any],
    *,
    memory: bool = True,
    max_depth: int = defaults.DEFAULT_SUBAGENT_MAX_DEPTH,
) -> AgentTool:
    """The ``subagent`` tool the harness wires by default.

    The builder rebuilds the child through ``build_agent`` (``create_harness``, injected to avoid
    importing ``agent.py``) from ``parent_config`` (the parent's ``create_harness`` keyword arguments,
    ``builtin_tools`` normalized to ``{name: True | False | cfg}``). The model picks from the parent's
    built-in and named consumer tools; the child always keeps the parent's MCP clients. ``memory``
    shares the parent's store(s) read-only; ``False`` builds delegates with no memory.
    """
    parent_tools = parent_config.get("tools") or []
    # Only named tools can join the selectable set; the SDK also accepts unnamed forms (lists, dicts).
    consumer_by_name = {t.tool_name: t for t in parent_tools if hasattr(t, "tool_name")}
    mcp_clients = [t for t in parent_tools if isinstance(t, MCPClient)]
    parent_builtin: dict[str, Any] = dict(parent_config["builtin_tools"])

    def builder(spec: AgentSpec) -> Agent:
        child_config = dict(parent_config)
        if isinstance(child_config.get("context_manager"), ContextManager):
            # A ContextManager instance carries per-agent state (stash, retrieval bookkeeping), so a
            # delegate must not share the parent's. Fall back to the default strategy for children.
            child_config["context_manager"] = defaults.DEFAULT_CONTEXT_MANAGER
        if spec.instructions is not None:
            child_config["instructions"] = spec.instructions
        if spec.tools is not None:
            # A selected built-in keeps its parent config; web_search isn't selectable (the child resolves it
            # for its own model) and carries over as-is.
            child_config["builtin_tools"] = {
                name: setting if name == "web_search" or name in spec.tools else False
                for name, setting in parent_builtin.items()
            }
            consumer = [consumer_by_name[t] for t in spec.tools if t in consumer_by_name]
            child_config["tools"] = [*consumer, *mcp_clients]
        if spec.model is not None:
            child_config["model"] = spec.model
        # Recall-only manager: the delegate searches shared memory but never writes.
        parent_memory = child_config.get("memory")
        if memory and isinstance(parent_memory, Mapping):
            child_config["memory"] = resolve_memory(
                stores=parent_memory.get("stores"),
                memory_dir=parent_memory.get("dir") or defaults.DEFAULT_MEMORY_DIR,
                writable=False,
            )
        else:
            child_config["memory"] = False
        return build_agent(**child_config)

    # web_search is resolved per model, not selectable; subagent stays in, bounded by the depth guard.
    builtin_names = [name for name, setting in parent_builtin.items() if setting is not False and name != "web_search"]
    inherited = [*builtin_names, *consumer_by_name]
    return make_subagent(
        builder=builder,
        presets={"generalist": GENERALIST},
        # The tool is built even when `subagent` is off, so the selectable set can be empty.
        tools=Choice(inherited, multiple=True) if inherited else Fixed([]),
        # Offer context sharing; the generalist preset defaults to "none" (isolated).
        context=Choice(_CONTEXT_MODES),
        max_depth=max_depth,
        description=_DESCRIPTION,
    )"""web_fetch: fetch a URL and answer a prompt about its content.

Fetches the URL, reduces it to text, and asks a small fast model to answer the prompt over that
content, returning the answer rather than the raw page so large payloads never reach the main
agent's context. The summarizer runs on the same provider as the main agent (see
``resolve_web_fetch_model`` in ``models.py``), so credentials always align.

By default the HTTP request runs as ``curl`` inside the agent's ``sandbox`` (the same seam ``shell``
and the file tools use), so a sandbox with network isolation or egress rules covers ``web_fetch``
too. ``transport="direct"`` opts back into a plain standard-library request from the harness process.
Candidate to port into the core SDK later; keep it minimal and SDK-idiomatic.
"""

from __future__ import annotations

import asyncio
import base64
import re
import shlex
import time
from typing import Any
from urllib.parse import urlparse
from urllib.request import HTTPRedirectHandler, Request, build_opener

from strands import Agent
from strands.models import Model
from strands.sandbox import Sandbox
from strands.tools.decorator import tool
from strands.types.tools import ToolContext

from strands_harness.sandbox import _shell_of
from strands_harness.types.agent import WebFetchTransport

_USER_AGENT = "strands-harness/1.0"
_TIMEOUT = 30
_MAX_BYTES = 5 * 1024 * 1024
_MAX_CHARS = 50_000
_CACHE_TTL_SECONDS = 15 * 60
# The characters RFC 3986 allows anywhere in a URL; anything else (whitespace, quotes, control
# characters, non-ASCII) is rejected before the URL reaches a shell or a socket.
_URL_CHARS = re.compile(r"[A-Za-z0-9\-._~:/?#\[\]@!$&'()*+,;=%]+")

_SUMMARIZER_PROMPT = (
    "You answer a request about a single fetched web page. Use only the provided content; if it "
    "does not contain the answer, say so plainly. Be concise and factual, and preserve concrete "
    "details (names, numbers, quotes, links) relevant to the request."
)


def _html_to_text(html: str) -> str:
    html = re.sub(r"(?is)<(script|style)\b.*?</\1>", " ", html)
    text = re.sub(r"(?s)<[^>]+>", " ", html)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n\s*\n\s*\n+", "\n\n", text)
    return text.strip()


def _validate_url(url: str) -> str:
    """Return ``url`` stripped, or raise ``ValueError`` unless it is a well-formed http(s) URL."""
    url = url.strip()
    if not _URL_CHARS.fullmatch(url):
        raise ValueError(
            "web_fetch URLs may only contain the characters RFC 3986 allows; percent-encode spaces and non-ASCII "
            "characters (and punycode the host) and retry."
        )
    parts = urlparse(url)
    if parts.scheme not in ("http", "https"):
        raise ValueError(f"web_fetch only supports http(s) URLs, got {url!r}.")
    if not parts.hostname:
        raise ValueError(f"web_fetch URL has no host: {url!r}.")
    return url


def _curl_command(url: str) -> str:
    # -g keeps ``{}``/``[]`` in the URL literal; --proto/--proto-redir keep the request and any redirect on
    # http(s) (curl would otherwise follow a redirect to ftp://); --fail turns HTTP errors into a non-zero
    # exit; -sS keeps curl's own error text on stderr. The body is spooled to a file the shell picks with
    # mktemp (so the path only ever has to make sense inside the sandbox), truncated there, and returned over
    # stdout as base64: ASCII survives the chunked stdout decoding that raw bytes would not, and the charset is
    # applied once here. stdout is the final hop's content type and URL, then the base64 body.
    return (
        "f=$(mktemp -t strands-web-fetch.XXXXXX) && "
        f"curl -sSL -g --fail --proto '=http,https' --proto-redir '=http,https' --max-time {_TIMEOUT} "
        f"-A {shlex.quote(_USER_AGENT)} -o \"$f\" -w '%{{content_type}}\\n%{{url_effective}}\\n' -- {shlex.quote(url)} "
        f'&& head -c {_MAX_BYTES} "$f" | base64; s=$?; rm -f "$f"; exit $s'
    )


def _powershell_curl_command(url: str) -> str:
    # The same contract for a sandbox whose shell is PowerShell (the local environment on Windows). ``curl.exe``
    # because plain ``curl`` is an Invoke-WebRequest alias there; the body is truncated and base64-encoded in
    # .NET. Errors are written through the console handle, not PowerShell's own error stream, which is
    # CLIXML-wrapped when stderr is a pipe; the ``try`` also turns a missing curl.exe into a plain exit 127.
    # ``-LiteralPath`` because ``%TEMP%`` may contain wildcard characters.
    quoted = "'" + url.replace("'", "''") + "'"
    return "\n".join(
        [
            '$f = Join-Path ([IO.Path]::GetTempPath()) "strands-web-fetch-$([guid]::NewGuid())"',
            "$s = 127",
            "try {",
            f"  curl.exe -sSL -g --fail --proto '=http,https' --proto-redir '=http,https' --max-time {_TIMEOUT} "
            f"-A '{_USER_AGENT}' -o $f --stderr \"$f.err\" -w '%{{content_type}}\\n%{{url_effective}}\\n' {quoted}",
            "  $s = $LASTEXITCODE",
            "  if ($s -eq 0) {",
            "    $in = [IO.File]::OpenRead($f)",
            f"    try {{ $b = (New-Object IO.BinaryReader $in).ReadBytes([Math]::Min($in.Length, {_MAX_BYTES})) }}"
            " finally { $in.Dispose() }",
            "    [Convert]::ToBase64String($b)",
            '  } elseif (Test-Path -LiteralPath "$f.err") { [Console]::Error.Write([IO.File]::ReadAllText("$f.err")) }',
            "} catch { if ($s -eq 0) { $s = 1 }; [Console]::Error.Write($_.Exception.Message) }",
            'Remove-Item -Force -LiteralPath $f, "$f.err" -ErrorAction SilentlyContinue',
            "exit $s",
        ]
    )


def _decode(data: bytes, content_type: str) -> str:
    match = re.search(r"charset=[\"']?([\w.-]+)", content_type, re.IGNORECASE)
    try:
        return data.decode(match.group(1) if match else "utf-8", errors="replace")
    except LookupError:
        return data.decode("utf-8", errors="replace")


def _to_text(data: bytes, content_type: str, resolved_url: str, url: str) -> tuple[str, str]:
    raw = _decode(data, content_type)
    text = _html_to_text(raw) if "html" in content_type.lower() else raw
    return resolved_url.strip() or url, text[:_MAX_CHARS]


async def _fetch_curl(sandbox: Sandbox, url: str) -> tuple[str, str]:
    """Fetch a validated ``url`` with ``curl`` inside ``sandbox``; raises ``RuntimeError`` when curl fails."""
    command = _powershell_curl_command(url) if await _shell_of(sandbox) == "powershell" else _curl_command(url)
    result = await sandbox.execute(command, timeout=_TIMEOUT + 5)
    if result.exit_code != 0:
        raise RuntimeError(result.stderr.strip() or f"curl exited with code {result.exit_code}")
    # Two header lines (the content-type line is empty when the header is absent), then the base64 body,
    # which base64(1) may wrap; whitespace is not part of the encoding.
    content_type, resolved_url, *body = result.stdout.split("\n") + ["", ""]
    data = base64.b64decode(re.sub(r"\s+", "", "".join(body)))
    return _to_text(data, content_type.strip(), resolved_url.strip(), url)


class _HttpOnlyRedirects(HTTPRedirectHandler):
    """Redirect handler that holds every hop to the same URL rules as the original request (urllib's
    default would also follow a redirect to ``ftp://``)."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):  # type: ignore[no-untyped-def]
        _validate_url(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def _fetch_direct_sync(url: str) -> tuple[str, str]:
    deadline = time.monotonic() + _TIMEOUT
    opener = build_opener(_HttpOnlyRedirects)
    with opener.open(Request(url, headers={"User-Agent": _USER_AGENT}), timeout=_TIMEOUT) as response:
        # ``timeout`` bounds each socket read; the deadline bounds the whole download.
        chunks: list[bytes] = []
        size = 0
        while size < _MAX_BYTES:
            chunk = response.read1(min(65536, _MAX_BYTES - size))
            if not chunk:
                break
            chunks.append(chunk)
            size += len(chunk)
            if time.monotonic() > deadline:
                raise TimeoutError(f"web_fetch gave up after {_TIMEOUT}s.")
        content_type = response.headers.get("Content-Type", "")
        resolved_url = response.geturl()
    return _to_text(b"".join(chunks), content_type, resolved_url, url)


async def _fetch_direct(url: str) -> tuple[str, str]:
    """Fetch a validated ``url`` from the harness process with the standard library (bypasses the sandbox)."""
    return await asyncio.to_thread(_fetch_direct_sync, url)


async def _fetch_text(sandbox: Sandbox, url: str, transport: WebFetchTransport) -> tuple[str, str]:
    """Fetch ``url`` over ``transport`` and reduce it to text. Returns ``(resolved_url, text)``; raises on failure."""
    url = _validate_url(url)
    if transport == "curl":
        return await _fetch_curl(sandbox, url)
    return await _fetch_direct(url)


def make_web_fetch(*, model: Model, transport: WebFetchTransport = "curl") -> Any:
    """Build a ``web_fetch`` tool whose summarizer answers over the fetched page using ``model``.

    ``transport`` is ``"curl"`` (run inside the agent's sandbox, the default) or ``"direct"`` (from the
    harness process).
    """
    if transport not in ("curl", "direct"):
        raise ValueError(f"web_fetch transport must be 'curl' or 'direct', got {transport!r}.")
    cache: dict[str, tuple[float, str, str]] = {}

    @tool(name="web_fetch", context="tool_context")
    async def web_fetch(url: str, tool_context: ToolContext, prompt: str = "") -> str:
        """Fetch a URL and answer a prompt about its content.

        Performs an HTTP GET, reduces the response to text, and asks a small fast model to answer
        the prompt using only that content, returning the answer rather than the raw page so large
        pages do not flood the conversation. Fetched content is cached for 15 minutes, so repeated
        fetches of the same URL are fast while each prompt is answered fresh.

        Args:
            url: The http(s) URL to fetch.
            tool_context: Injected by the framework. Not user-facing.
            prompt: What to extract from or answer about the fetched content. Leave empty to get
                the whole page content back verbatim instead of a model-generated answer.
        """
        cached = cache.get(url)
        if cached and cached[0] > time.monotonic():
            resolved_url, text = cached[1], cached[2]
        else:
            try:
                resolved_url, text = await _fetch_text(tool_context.agent.sandbox, url, transport)
            except Exception as exc:
                return f"Failed to fetch {url}: {exc}"
            cache[url] = (time.monotonic() + _CACHE_TTL_SECONDS, resolved_url, text)

        if not prompt.strip():
            return text

        summarizer = Agent(model=model, system_prompt=_SUMMARIZER_PROMPT, callback_handler=None)
        result = await summarizer.invoke_async(
            f"Fetched URL: {resolved_url}\n\nRequest: {prompt}\n\n--- Content ---\n{text}"
        )
        return str(result)

    return web_fetch"""web_search: search the web and return the top results as numbered sources.

Two backends serve the tool. Amazon Bedrock AgentCore's ``InvokeWebSearch`` API is the default on
Bedrock models. The opt-in Exa tool (``builtin_tools={"web_search": "exa"}``) is backed by Exa's
hosted MCP server, a third party that receives the queries; the keyless free tier covers getting
started and ``EXA_API_KEY`` lifts the rate limit in place. A plain ``True`` on OpenAI, Anthropic,
Gemini and Mantle GPT models is a model flag instead and no tool is built (see ``agent.py``). The
tool/backend split keeps the model-facing contract fixed while the search provider behind it can
change.
"""

from __future__ import annotations

import asyncio
import contextlib
import logging
import os
import re
import threading
from collections.abc import Awaitable, Callable
from datetime import timedelta
from typing import Any, TypedDict

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError, NoCredentialsError
from strands.models.bedrock import DEFAULT_BEDROCK_REGION
from strands.tools.decorator import tool
from strands.tools.mcp import MCPClient

logger = logging.getLogger(__name__)

_AGENTCORE_WEB_SEARCH_ID = "web-search.v1"
_EXA_MCP_URL = "https://mcp.exa.ai/mcp"
_EXA_TOOL = "web_search_exa"
_TIMEOUT = timedelta(seconds=30)
_MAX_RESULTS = 10
_SNIPPET_CHARS = 500
# Appended to a permanent failure's tool result, so the model stops retrying.
_ANSWER_WITHOUT_SEARCH = " web_search is unavailable here; answer without it."


class SearchResult(TypedDict):
    title: str
    url: str
    snippet: str


SearchBackend = Callable[[str, int], Awaitable[list[SearchResult]]]


class WebSearchError(Exception):
    """A backend failure with a message the model can act on."""


def _parse_exa(text: str) -> list[SearchResult]:
    """Split Exa's ``---``-separated ``Title:/URL:/.../Highlights:`` blocks into results.

    Only a block that opens with a ``Title:`` line directly followed by a ``URL:`` line counts, so
    those words inside a page's highlighted text do not start a source (a highlight would also have
    to carry Exa's ``---`` separator to do that).
    """
    results: list[SearchResult] = []
    for block in re.split(r"(?m)^---\s*$", text):
        head = re.match(r"\s*Title: (.*)\r?\nURL: (\S+)", block)
        if not head:
            continue
        highlights = block.split("Highlights:", 1)[1] if "Highlights:" in block else ""
        snippet = re.sub(r"\s+", " ", highlights).strip()[:_SNIPPET_CHARS]
        results.append({"title": head.group(1).strip(), "url": head.group(2), "snippet": snippet})
    return results


def _exa_call(query: str, max_results: int, api_key: str | None) -> list[SearchResult]:
    """One ``web_search_exa`` call over the SDK's MCP client; the session lives only for this call."""
    client = MCPClient(url=_EXA_MCP_URL, headers={"x-api-key": api_key} if api_key else None)
    try:
        client.start()
    except Exception as exc:
        raise WebSearchError(f"could not reach Exa's MCP server at {_EXA_MCP_URL} ({exc})") from exc
    try:
        result = client.call_tool_sync(
            tool_use_id="web_search",
            name=_EXA_TOOL,
            arguments={"query": query, "numResults": max_results},
            read_timeout_seconds=_TIMEOUT,
        )
    finally:  # a teardown error must not discard a result already in hand
        with contextlib.suppress(Exception):
            client.stop(None, None, None)
    text = "\n".join(c["text"] for c in result["content"] if isinstance(c.get("text"), str))
    if result["status"] == "error":
        raise WebSearchError(text or "Exa reported an error")
    return _parse_exa(text)


def _exa_backend(api_key: str | None = None) -> SearchBackend:
    """Search backend over Exa's hosted MCP server; ``api_key`` defaults to ``EXA_API_KEY`` (read per call)."""

    async def search(query: str, max_results: int) -> list[SearchResult]:
        key = api_key if api_key is not None else os.environ.get("EXA_API_KEY")
        try:
            return await asyncio.to_thread(_exa_call, query, max_results, key)
        except Exception as exc:
            if key:
                raise
            # The SDK client hides the HTTP status, so a keyless 429 is not distinguishable here.
            raise WebSearchError(f"{exc} (Exa's keyless tier is rate limited; set EXA_API_KEY to lift it.)") from exc

    return search


def _unavailable(state: dict[str, Any], lock: threading.Lock, reason: str) -> str:
    """Remember a permanent AgentCore failure (logged once) and return what the model is told."""
    with lock:
        if "unavailable" not in state:
            logger.warning("web_search: AgentCore web search is unavailable, so every search will fail: %s", reason)
            state["unavailable"] = reason + _ANSWER_WITHOUT_SEARCH
        return str(state["unavailable"])


def _agentcore_backend(
    boto_session: boto3.Session | None = None,
    boto_client_config: Config | None = None,
    region_name: str | None = None,
    endpoint_url: str | None = None,
) -> SearchBackend:
    """Search backend over Amazon Bedrock AgentCore's ``InvokeWebSearch`` API, authorized by IAM.

    Configured like ``BedrockModel`` (see ``make_agentcore_web_search``). A missing permission,
    missing credentials, or an unsupported region is permanent, so it is remembered (and logged
    once) and later calls fail without a request.
    """
    if region_name and boto_session:
        raise ValueError("Cannot specify both `region_name` and `boto_session`.")
    # Bounded like the Exa path; a passed config overrides these.
    config = Config(
        connect_timeout=10,
        read_timeout=int(_TIMEOUT.total_seconds()),
        retries={"total_max_attempts": 2, "mode": "standard"},
    )
    if boto_client_config:
        config = config.merge(boto_client_config)
    state: dict[str, Any] = {}  # the client is built on first search, so constructing a harness stays cheap
    lock = threading.Lock()  # parallel first searches run in separate threads

    def call(query: str, max_results: int) -> list[SearchResult]:
        with lock:
            if "unavailable" in state:
                raise WebSearchError(state["unavailable"])
            if "client" not in state:
                session = boto_session or boto3.Session()
                state["region"] = (
                    region_name or session.region_name or os.environ.get("AWS_REGION") or DEFAULT_BEDROCK_REGION
                )
                state["client"] = session.client(
                    "bedrock-agentcore", region_name=state["region"], config=config, endpoint_url=endpoint_url
                )
        try:
            response = state["client"].invoke_web_search(
                webSearchId=_AGENTCORE_WEB_SEARCH_ID, searchQuery=query, maxResults=max_results
            )
        except NoCredentialsError as exc:
            reason = (
                f"{exc} (AgentCore web search is signed with AWS credentials; a Bedrock API key does not cover it)."
            )
            raise WebSearchError(_unavailable(state, lock, reason)) from exc
        except ClientError as exc:
            code = exc.response.get("Error", {}).get("Code")
            status = exc.response.get("ResponseMetadata", {}).get("HTTPStatusCode")
            # A modeled ResourceNotFoundException (e.g. an unknown webSearchId) is a 404 too; only the
            # unmodeled routing 404 means the region lacks the API.
            if status == 404 and code != "ResourceNotFoundException":
                reason = f"AgentCore web search is not available in {state['region']} ({exc})."
            elif code == "AccessDeniedException":
                resource = f"arn:aws:bedrock-agentcore:{state['region']}:aws:tool/{_AGENTCORE_WEB_SEARCH_ID}"
                reason = f"{exc} (the caller needs bedrock-agentcore:InvokeWebSearch on {resource})."
            else:
                raise
            raise WebSearchError(_unavailable(state, lock, reason)) from exc
        return [
            {
                "title": result.get("title") or result.get("url", ""),
                "url": result.get("url", ""),
                "snippet": " ".join(result.get("text", "").split())[:_SNIPPET_CHARS],
            }
            for result in response.get("results", [])
        ]

    async def search(query: str, max_results: int) -> list[SearchResult]:
        return await asyncio.to_thread(call, query, max_results)

    return search


def make_agentcore_web_search(
    *,
    boto_session: boto3.Session | None = None,
    boto_client_config: Config | None = None,
    region_name: str | None = None,
    endpoint_url: str | None = None,
) -> Any:
    """Build a ``web_search`` tool over Amazon Bedrock AgentCore web search, configured like ``BedrockModel``.

    Args:
        boto_session: Session supplying the credentials (which need ``bedrock-agentcore:InvokeWebSearch``)
            and region. Defaults to a new ``boto3.Session()``.
        boto_client_config: Client configuration, merged over the tool's timeouts and retry limit.
        region_name: AWS region. Defaults to the session's, then ``AWS_REGION``, then ``us-west-2``.
        endpoint_url: Custom endpoint, e.g. a VPC endpoint (PrivateLink).

    Raises:
        ValueError: If both ``region_name`` and ``boto_session`` are given.
    """
    return _search_tool(_agentcore_backend(boto_session, boto_client_config, region_name, endpoint_url))


def make_exa_web_search() -> Any:
    """Build a ``web_search`` tool over Exa's hosted search (``EXA_API_KEY`` lifts the keyless rate limit)."""
    return _search_tool(_exa_backend())


def _search_tool(backend: SearchBackend) -> Any:
    """Build a ``web_search`` tool that formats ``backend``'s results as a numbered ``Sources:`` list."""

    @tool(name="web_search")
    async def web_search(query: str, max_results: int = 5) -> str:
        """Search the web and return the top results as numbered sources with a short excerpt each.

        Args:
            query: What to search for. A descriptive sentence works better than bare keywords.
            max_results: How many results to return, 1-10.
        """
        try:
            results = await backend(query, max(1, min(max_results, _MAX_RESULTS)))
        except Exception as exc:  # any backend failure becomes text the model can act on
            return f"web_search failed: {str(exc) or type(exc).__name__}"
        if not results:
            return "No results."
        lines = ["Sources:"]
        for number, result in enumerate(results, 1):
            lines.append(f"{number}. {' '.join(result['title'].split())} — {result['url']}")
            if result["snippet"]:
                lines.append(f"   {' '.join(result['snippet'].split())}")
        return "\n".join(lines)

    return web_search


exa_web_search = make_exa_web_search()
"""The ``web_search`` tool served by Exa (``EXA_API_KEY`` is read per call).""""""Filesystem tools: ``read``, ``write``, ``edit``.

Thin tools that route file access through the same ``tool_context.agent.sandbox`` seam the SDK's
file editor uses, so they behave identically across host and container filesystems. They are
candidates to port into the core SDK later; keep them minimal and SDK-idiomatic.
"""

from __future__ import annotations

import ntpath
import posixpath
import re

from strands.tools.decorator import tool
from strands.types.tools import ToolContext, ToolResult

_READ_DEFAULT_LIMIT = 2000

# Media formats the SDK accepts in tool results, selected by file extension because the sandbox seam
# exposes no MIME metadata. Text-representable document formats (csv, html, txt, md) stay on the
# numbered-lines path, which supports citing and paging. Video is omitted: the SDK's tool results do
# not accept video content.
_IMAGE_EXTENSIONS = ("png", "jpg", "jpeg", "gif", "webp")
_DOCUMENT_FORMATS = ("pdf", "doc", "docx", "xls", "xlsx")

# For images the extension only selects the media path; the signature decides the format. A non-image or
# mislabeled file sent as a success image block poisons history (every later request fails on it).
_IMAGE_SIGNATURES = ((b"\x89PNG\r\n\x1a\n", "png"), (b"\xff\xd8\xff", "jpeg"), (b"GIF87a", "gif"), (b"GIF89a", "gif"))


def _validate_path(path: str) -> None:
    # The path belongs to the sandbox, not the host, so accept either platform's notion of absolute. The two
    # libraries disagree only on backslash-rooted-without-drive (``\foo``: Node yes, Python 3.13 no); that
    # divergence is intentional and stdlib-driven, so do not hand-roll the check to make the SDKs agree.
    if not (posixpath.isabs(path) or ntpath.isabs(path)):
        raise ValueError(
            f"The path {path} is not absolute; it should start with '/' (or a drive letter or UNC share on Windows)."
        )
    if ".." in re.split(r"[/\\]", path):
        raise ValueError("Invalid path: path traversal is not allowed.")


def _number_lines(content: str, start: int) -> str:
    return "\n".join(f"{i + start:>6}\t{line}" for i, line in enumerate(content.split("\n")))


def _extension(path: str) -> str:
    name = re.split(r"[/\\]", path)[-1]
    return name.rpartition(".")[2].lower() if "." in name else ""


def _document_name(path: str) -> str:
    """Sanitize a filename into a model-safe document name.

    Bedrock accepts only alphanumerics, whitespace, hyphens, parentheses, and square brackets
    in document names, with no consecutive whitespace.
    """
    name = re.split(r"[/\\]", path)[-1]
    name = re.sub(r"[^a-zA-Z0-9\s\-()\[\]]", " ", name)
    name = re.sub(r"\s+", " ", name).strip()
    return name or "document"


def _sniff_image_format(data: bytes) -> str | None:
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return next((fmt for signature, fmt in _IMAGE_SIGNATURES if data.startswith(signature)), None)


def _media_placeholder(path: str, kind: str, media_format: str, size: int) -> str:
    return (
        f"[{kind} file: {path} ({media_format}, {size} bytes). This model cannot view "
        f"{kind.lower()} files, so its contents are not shown. Use shell tools if the file has a "
        f"text-extractable form.]"
    )


def make_read(media: bool = True):
    """Build the ``read`` tool.

    Args:
        media: Return images and binary documents as viewable media. Set ``False`` for a model that
            rejects media blocks, and ``read`` describes those files in text instead. See
            ``_supports_media`` in ``models``.
    """

    @tool(name="read", context="tool_context")
    async def read(
        path: str, tool_context: ToolContext, offset: int | None = None, limit: int | None = None
    ) -> str | ToolResult:
        """Read a file. Text returns ``cat -n`` style numbered lines so you can cite ``path:line``; images
        (png/jpg/jpeg/gif/webp) and binary documents (pdf/doc/docx/xls/xlsx) return media you can view directly.

        Args:
            path: Absolute path to the file.
            tool_context: Injected by the framework. Not user-facing.
            offset: 1-indexed line to start from. Defaults to the first line. Text files only.
            limit: Maximum number of lines to return. Defaults to 2000. Text files only.
        """
        _validate_path(path)
        extension = _extension(path)

        if extension in _IMAGE_EXTENSIONS:
            data = await tool_context.agent.sandbox.read_file(path)
            image_format = _sniff_image_format(data)
            if image_format is None:
                raise ValueError(
                    f"{path} has a .{extension} extension but its {len(data)} bytes are not a png, jpeg, gif, or webp "
                    f"image. Identify it with `file`; if it is text, read it with `cat`."
                )
            if not media:
                return _media_placeholder(path, "Image", image_format, len(data))
            return {
                "toolUseId": tool_context.tool_use["toolUseId"],
                "status": "success",
                "content": [{"image": {"format": image_format, "source": {"bytes": data}}}],
            }

        if extension in _DOCUMENT_FORMATS:
            data = await tool_context.agent.sandbox.read_file(path)
            if not media:
                return _media_placeholder(path, "Document", extension, len(data))
            return {
                "toolUseId": tool_context.tool_use["toolUseId"],
                "status": "success",
                "content": [
                    {"document": {"format": extension, "name": _document_name(path), "source": {"bytes": data}}}
                ],
            }

        content = await tool_context.agent.sandbox.read_text(path)

        lines = content.split("\n")
        start = max(0, (offset - 1) if offset else 0)
        count = limit if limit is not None else _READ_DEFAULT_LIMIT
        window = lines[start : start + count]
        if not window:
            return f"[File has {len(lines)} lines; offset {offset} is past the end.]"

        numbered = _number_lines("\n".join(window), start + 1)
        if start > 0 or start + count < len(lines):
            shown_end = start + len(window)
            numbered += f"\n[Showing lines {start + 1}-{shown_end} of {len(lines)}. Use offset/limit to read more.]"
        return numbered

    return read


read = make_read()


@tool(name="write", context="tool_context")
async def write(path: str, content: str, tool_context: ToolContext) -> str:
    """Write a file, creating it or overwriting it. Use ``edit`` for surgical changes to a large file.

    Args:
        path: Absolute path to the file.
        content: The full file content to write.
        tool_context: Injected by the framework. Not user-facing.
    """
    _validate_path(path)
    await tool_context.agent.sandbox.write_text(path, content)
    line_count = 0 if content == "" else len(content.split("\n"))
    return f"Wrote {line_count} lines to {path}."


@tool(name="edit", context="tool_context")
async def edit(path: str, old_str: str, new_str: str, tool_context: ToolContext) -> str:
    """Replace an exact string in a file. ``old_str`` must appear exactly once.

    Args:
        path: Absolute path to the file.
        old_str: Exact text to find. Must be unique within the file.
        new_str: Replacement text.
        tool_context: Injected by the framework. Not user-facing.
    """
    _validate_path(path)
    sandbox = tool_context.agent.sandbox
    content = await sandbox.read_text(path)

    occurrences = content.count(old_str)
    if occurrences == 0:
        raise ValueError(f"old_str did not appear verbatim in {path}.")
    if occurrences > 1:
        raise ValueError(f"old_str appears {occurrences} times in {path}; make it unique.")

    await sandbox.write_text(path, content.replace(old_str, new_str, 1))
    return f"Edited {path}.""""Types in the :func:`strands_harness.create_harness` signature.

Mirrors the SDK's ``strands.types.agent``: data shapes are ``TypedDict(total=False)`` named
``*Config``, closed vocabularies are ``Literal`` aliases, and a param that accepts several shapes
gets an ``*Option`` alias. Where an option *is* an SDK field, the SDK type is reused so a wrapper
around ``create_harness`` can be typed the same way.
"""

from __future__ import annotations

from typing import Literal

from strands.experimental.context_manager import ContextManager, ContextManagerConfig
from strands.memory import MemoryStore
from strands.models import Model, ModelRouter
from typing_extensions import TypedDict

Effort = Literal["auto", "off", "minimal", "low", "medium", "high", "xhigh", "max"]
"""Reasoning effort for the resolved model.

``"auto"`` picks the model vendor's default level from the shared model info (what Claude Code,
Codex, or Gemini CLI run the model at), else the provider's ``"high"``; ``"off"``
disables reasoning (the provider's ``none``, or no thinking block where there is no such level).
The other levels are validated against the resolved provider and, on Bedrock, the model family.
"""

BuiltinToolName = Literal[
    "shell",
    "read",
    "write",
    "edit",
    "web_fetch",
    "web_search",
    "programmatic_tool_caller",
    "subagent",
]
"""Names accepted in ``builtin_tools``; ``web_search`` is the provider's native search, or AgentCore's on Bedrock."""

BuiltinPluginName = Literal["todos", "environment"]
"""Names accepted in ``builtin_plugins``."""


WebFetchTransport = Literal["curl", "direct"]
"""How ``web_fetch`` makes its request: ``curl`` inside the agent's sandbox, or ``direct`` from the process."""


class WebFetchConfig(TypedDict, total=False):
    """Per-tool configuration for ``web_fetch``.

    Attributes:
        model: Summarizer model for fetched pages (also reused for memory extraction). A
            ``provider/name`` string, a ``Model``, or a ``ModelRouter``; omit for the provider's
            small model.
        transport: ``"curl"`` (the default) runs the request as ``curl`` inside the agent's
            ``sandbox``, so the sandbox's network controls apply; ``"direct"`` issues it from the
            harness process with the standard library, bypassing the sandbox.
    """

    model: Model | ModelRouter | str
    transport: WebFetchTransport


class ReadConfig(TypedDict, total=False):
    """Per-tool configuration for ``read``.

    Attributes:
        media: Return images and binary documents as viewable media. Defaults to whether the
            agent's model accepts media blocks; set ``False`` to always describe them in text.
    """

    media: bool


class ShellConfig(TypedDict, total=False):
    """Per-tool configuration for ``shell``.

    Attributes:
        description: Tool description shown to the model; omit for the SDK's default.
    """

    description: str


class ProgrammaticToolCallerConfig(TypedDict, total=False):
    """Per-tool configuration for ``programmatic_tool_caller``.

    Attributes:
        allowed_tools: Names of the agent's other tools the code may call; omit for all of them.
        timeout: Wall-clock bound in seconds for one run, tool calls included; ``None`` for no bound.
    """

    allowed_tools: list[str] | None
    timeout: float | None


class SubagentConfig(TypedDict, total=False):
    """Per-tool configuration for ``subagent``.

    Attributes:
        max_depth: How many levels of delegation a child may itself open (default 2); 0 removes the tool.
    """

    max_depth: int


BuiltinToolsConfig = TypedDict(
    "BuiltinToolsConfig",
    {
        "*": bool,
        "read": bool | ReadConfig,
        "shell": bool | ShellConfig,
        "read": bool,
        "write": bool,
        "edit": bool,
        "web_fetch": bool | WebFetchConfig,
        "web_search": bool | Literal["exa"],
        "programmatic_tool_caller": bool | ProgrammaticToolCallerConfig,
        "subagent": bool | SubagentConfig,
    },
    total=False,
)
BuiltinToolsConfig.__doc__ = """Edits to the harness's default built-in tool set.

A mapping is applied on top of the defaults: ``False`` disables a tool, ``True`` enables it, and a
per-tool config object enables and configures it. The ``"*"`` key (default ``True``) selects the
default set as the starting point; write ``False`` to start from nothing and enable tools one by one.

Attributes:
    *: Start from the default set (``True``, the default) or from nothing (``False``).
    shell: Run shell commands; a :class:`ShellConfig` also sets its description.
    read: Read files.
    write: Write files.
    edit: Edit files in place.
    web_fetch: Fetch and summarize web pages; a :class:`WebFetchConfig` also picks the summarizer.
    web_search: Search the web. On its own this is the provider's native search, AgentCore web
        search on Bedrock, and nothing where the provider has neither; ``"exa"`` serves it from
        Exa's hosted search on any model, replacing the default where there is one (a third party
        that sees the queries; keyless; ``EXA_API_KEY`` lifts its rate limit).
    programmatic_tool_caller: Orchestrate tools from code; a :class:`ProgrammaticToolCallerConfig`
        also narrows the callable tools and bounds a run.
    subagent: Delegate to sub-agents; a :class:`SubagentConfig` also bounds delegation depth.
"""


class SessionConfig(TypedDict, total=False):
    """Session persistence settings for ``session=``.

    Attributes:
        id: Session id; sanitized to ``[a-z0-9_-]``. Omit to mint a fresh short id per agent.
        dir: Directory the session (and offloaded context) is stored under. Default
            ``./.agent/sessions``.
    """

    id: str
    dir: str


class MemoryConfig(TypedDict, total=False):
    """Long-term memory settings for ``memory=``.

    Attributes:
        dir: Directory of the harness's file-backed memory store. Default ``./.agent/memory``.
        stores: Memory stores to manage under the harness's memory policy instead of the file store.
    """

    dir: str
    stores: list[MemoryStore]


ContextManagerStrategy = Literal["auto", "agentic"]
"""Named context-management strategies.

Defined locally because the SDK moves this alias between modules across releases
(``strands.agent.agent`` in 1.55, ``strands._context_manager`` in 1.56); the literal
values are the stable contract.
"""

ContextManagerOption = ContextManagerStrategy | ContextManagerConfig | ContextManager | Literal[False] | None
"""What ``context_manager=`` accepts.

A strategy name (``"auto"`` or ``"agentic"``), a :class:`ContextManagerConfig` mapping
(``ContextManager(**config)``), a ready ``ContextManager`` instance, or ``False``/``None`` to
turn context management off.
"""

__all__ = [
    "BuiltinPluginName",
    "BuiltinToolName",
    "BuiltinToolsConfig",
    "ContextManagerConfig",
    "ContextManagerOption",
    "Effort",
    "MemoryConfig",
    "ProgrammaticToolCallerConfig",
    "SessionConfig",
    "ReadConfig",
    "ShellConfig",
    "SubagentConfig",
    "WebFetchConfig",
    "WebFetchTransport",
]"""The harness factory: a preconfigured ``strands.Agent`` in one call."""

from __future__ import annotations

import logging
import os
import uuid
from collections.abc import Mapping, Sequence
from typing import Any, Literal

from strands import Agent, BackgroundTasksConfig
from strands.experimental.context_manager import ContextManager
from strands.memory import MemoryManager
from strands.models import Model, ModelRouter
from strands.plugins import Plugin
from strands.session import SessionManager, SnapshotSessionManager
from strands.storage import LocalFileStorage
from strands.tools.mcp import MCPClient, MCPServerConfig
from strands.types.tools import AgentTool
from strands.vended_plugins.skills import AgentSkills, SkillSources
from strands.vended_tools import make_shell

from strands_harness import defaults
from strands_harness.interventions import InterventionsOption, resolve_interventions
from strands_harness.memory import resolve_memory
from strands_harness.models import (
    _supports_media,
    _web_search_kind,
    resolve_model,
    resolve_web_fetch_model,
)
from strands_harness.options import (
    _builtin_tool_config,
    _check_caching,
    _memory_config,
    _normalize_builtin_tools,
    _sanitize_session_id,
    _session_config,
)
from strands_harness.plugins import EnvironmentContext, Todos
from strands_harness.prompt import build_system_prompt
from strands_harness.telemetry import setup_telemetry
from strands_harness.tools import (
    edit,
    exa_web_search,
    make_agentcore_web_search,
    make_programmatic_tool_caller,
    make_read,
    make_web_fetch,
    write,
)
from strands_harness.tools.subagent import build_default_subagent
from strands_harness.types.agent import (
    BuiltinPluginName,
    BuiltinToolName,
    BuiltinToolsConfig,
    ContextManagerOption,
    Effort,
    MemoryConfig,
    SessionConfig,
)

logger = logging.getLogger(__name__)

# Built-in plugins, each toggled by name via ``builtin_plugins``. Unlike the skills plugin (wired from
# its own option), these are opt-out feature plugins that only bundle a tool and a loop-level
# behavior; the map is the seam to grow the set (e.g. memories) later.
_BUILTIN_PLUGINS = {"todos": Todos, "environment": EnvironmentContext}

# The delegation tool always runs in the background: its calls are long-running subtasks whose
# intermediate work should stay out of the parent's turn.
_ALWAYS_BACKGROUND_TOOL_NAMES = frozenset({"subagent"})

# Sentinel for ``caching``: distinguishes "not passed" (the default, which warns on an unsupported
# provider) from an explicit value like ``caching=None`` (off) or ``caching=True`` (which raises on
# an unsupported provider string, and only warns when the model is a ``Model`` instance).
_UNSET: Any = object()


def _builtin_tools(parent_config: dict[str, Any], web_search: str | None) -> dict[str, Any]:
    """The built-in tools by name. Each configurable one is built from its factory with the config it
    was enabled with (``{}`` for ``True``, see ``_BUILTIN_TOOL_CONFIG_KEYS``); ``web_fetch`` also
    derives its summarizer from the agent's model, ``subagent`` takes the whole parent config so it
    can rebuild a child the way this agent was built. ``subagent``'s own delegation-depth budget
    lives on ``agent.state``, tracked by the tool itself. ``web_search`` is the AgentCore tool when
    that is its mode (``_web_search_mode``) and the Exa tool otherwise."""
    enabled = parent_config["builtin_tools"]
    web_fetch_config = _builtin_tool_config(enabled, "web_fetch")
    web_fetch_model = resolve_web_fetch_model(parent_config["model"], web_fetch_config.pop("model", None))
    tools = (
        make_shell(**_builtin_tool_config(enabled, "shell")),
        make_read(**{"media": _supports_media(parent_config["model"]), **_builtin_tool_config(enabled, "read")}),
        write,
        edit,
        make_web_fetch(model=web_fetch_model, **web_fetch_config),
        make_agentcore_web_search() if web_search == "agentcore" else exa_web_search,
        make_programmatic_tool_caller(**_builtin_tool_config(enabled, "programmatic_tool_caller")),
        build_default_subagent(create_harness, parent_config, **_builtin_tool_config(enabled, "subagent")),
    )
    return {t.tool_name: t for t in tools}


def _select_builtin_tools(enabled: Mapping[str, Any], tools: dict[str, Any]) -> list[Any]:
    # A config mapping enables the tool even when empty (``{"web_fetch": {}}`` is "on with
    # defaults"), so only ``False`` means off.
    return [tools[name] for name, setting in enabled.items() if setting is not False]


def _web_search_mode(
    setting: Any, explicit: bool, model: Model | ModelRouter | str | None
) -> Literal["native", "agentcore", "exa"] | None:
    """How ``web_search`` is served for ``model``: ``"exa"`` (the third-party tool, whenever opted
    into with ``"exa"``), ``"native"`` (a model flag), ``"agentcore"`` (the AgentCore tool, on
    Bedrock), or ``None`` (off)."""
    if setting is False:
        return None
    if setting == "exa":
        logger.warning(
            "web_search is opted into Exa (exa.ai), a third-party service: every search query leaves your "
            "environment and is subject to Exa's privacy policy (https://exa.ai/privacy-policy)."
        )
        return "exa"
    kind = _web_search_kind(model)
    if kind is not None:
        return kind
    target = (
        "A pre-built ModelRouter"
        if isinstance(model, ModelRouter)
        else "A pre-built Model instance"
        if isinstance(model, Model)
        else f"Model {model or defaults.DEFAULT_MODEL}"
    )
    if explicit:
        raise ValueError(
            f"{target} has no built-in web search. Pass builtin_tools={{'web_search': 'exa'}} to search "
            "through Exa (a third party), or remove 'web_search' from builtin_tools. See https://strandsagents.com/docs/user-guide/harness/tools/web-access/#web_search"
        )
    # Info, not a warning: the user didn't ask for search, and nothing failed.
    logger.info(
        "%s has no built-in web search, so the web_search tool is disabled. To enable it through Exa "
        "(a third party), pass builtin_tools={'web_search': 'exa'}. See %s",
        target,
        "https://strandsagents.com/docs/user-guide/harness/tools/web-access/#web_search",
    )
    return None


def _skills_plugin(skills: bool | SkillSources | AgentSkills | None) -> AgentSkills | None:
    """The skills plugin for ``skills``: the default dir when present (``True``), the sources named
    (passed through untouched; the SDK reports a missing path), or the instance verbatim."""
    if skills is None or skills is False:
        return None
    if isinstance(skills, AgentSkills):
        return skills
    if skills is True:
        return AgentSkills(skills=[defaults.DEFAULT_SKILLS_DIR]) if os.path.isdir(defaults.DEFAULT_SKILLS_DIR) else None
    if isinstance(skills, list) and not skills:
        return None
    return AgentSkills(skills=skills)


def _has_skills(plugins: list[Any]) -> bool:
    return any(isinstance(p, AgentSkills) for p in plugins)


def _select_builtin_plugins(names: Sequence[str] | None, existing: list[Any]) -> list[Any]:
    if names is None:
        names = defaults.DEFAULT_BUILTIN_PLUGINS
    selected = []
    for name in names:
        if name not in _BUILTIN_PLUGINS:
            available = ", ".join(sorted(_BUILTIN_PLUGINS))
            raise ValueError(f"Unknown built-in plugin {name!r}. Available: {available}.")
        plugin_cls = _BUILTIN_PLUGINS[name]
        if not any(isinstance(p, plugin_cls) for p in existing):
            selected.append(plugin_cls())
    return selected


def _check_name_collisions(*sources: tuple[str, bool, list[Any]]) -> None:
    """Raise if two tools would register under the same name, so a collision fails at construction
    with the losing source named rather than one tool silently disappearing. Names differing only by
    ``-``/``_`` collide, matching the SDK tool registry. Each source is ``(label, is_builtin, tools)``;
    the remedy only mentions dropping a built-in when a built-in is actually one of the two sources."""
    seen: dict[str, tuple[str, bool]] = {}
    for label, is_builtin, tools in sources:
        for tool in tools:
            # Only resolved tool objects have a fixed name here; the SDK also accepts strings, dicts,
            # modules, and nested lists in ``tools`` and resolves them later, so skip those.
            if not isinstance(tool, AgentTool):
                continue
            key = tool.tool_name.replace("-", "_")
            if key in seen:
                prior_label, prior_builtin = seen[key]
                where = label if prior_label == label else f"{prior_label} and {label}"
                if is_builtin or prior_builtin:
                    remedy = "Rename the tool you passed, or drop the built-in via builtin_tools / builtin_plugins."
                else:
                    remedy = "Rename one so each tool has a unique name."
                raise ValueError(f"Tool name {tool.tool_name!r} is registered more than once (from {where}). {remedy}")
            seen[key] = (label, is_builtin)


def _drop_sandbox_tools(agent: Agent) -> None:
    """Drop the tools the sandbox vends (e.g. ``sandbox_bash``); the harness's built-ins already route through it."""
    for tool in agent.sandbox.get_tools():
        agent.tool_registry.registry.pop(tool.tool_name, None)


def _plugin_tools(plugins: list[Any]) -> list[Any]:
    """The tools each plugin vends (e.g. the todos plugin's ``todo_write``), via the SDK's ``.tools``."""
    return [tool for plugin in plugins for tool in (getattr(plugin, "tools", None) or [])]


def _resolve_background_tasks(
    configured: bool | BackgroundTasksConfig | None,
    forced: Sequence[AgentTool],
) -> Literal[False] | BackgroundTasksConfig:
    if configured is False:
        return False

    policy: BackgroundTasksConfig = {"agentic": ["*"]} if configured is None or configured is True else configured
    forced_names = {tool.tool_name for tool in forced}

    def omit_forced(selectors: Sequence[AgentTool | str]) -> list[AgentTool | str]:
        return [
            selector
            for selector in selectors
            if selector == "*" or (selector if isinstance(selector, str) else selector.tool_name) not in forced_names
        ]

    always = [*omit_forced(policy.get("always", [])), *forced]
    resolved: BackgroundTasksConfig = {**policy}
    if "agentic" in policy:
        resolved["agentic"] = omit_forced(policy["agentic"])
    if always or "always" in policy:
        resolved["always"] = always
    if "never" in policy:
        resolved["never"] = omit_forced(policy["never"])
    return resolved


def create_harness(
    *,
    model: Model | ModelRouter | str | None = None,
    effort: Effort = defaults.DEFAULT_EFFORT,
    instructions: str | None = None,
    tools: list[Any] | None = None,
    plugins: list[Plugin] | None = None,
    mcp_servers: str | dict[str, MCPServerConfig] | None = None,
    builtin_tools: Sequence[BuiltinToolName] | BuiltinToolsConfig | None = None,
    background_tasks: bool | BackgroundTasksConfig | None = None,
    caching: Literal["auto"] | bool | None = _UNSET,
    context_manager: ContextManagerOption = defaults.DEFAULT_CONTEXT_MANAGER,
    session: bool | SessionConfig | SessionManager | None = True,
    skills: bool | SkillSources | AgentSkills | None = True,
    memory: bool | MemoryConfig | MemoryManager | None = True,
    builtin_plugins: list[BuiltinPluginName] | None = None,
    interventions: InterventionsOption = None,
    **agent_kwargs: Any,
) -> Agent:
    """Build a preconfigured Strands agent with the harness's defaults enabled.

    Every default is overridable, and the return value is a plain ``strands.Agent`` that can
    be modified further after construction. Any keyword accepted by ``Agent`` may be passed
    through ``agent_kwargs``; an explicit SDK value there (``session_manager``, ``memory_manager``,
    ``system_prompt``, ...) always beats the harness sugar it corresponds to.

    Args:
        model: A ``Model`` or ``ModelRouter`` instance, a ``"provider/name"`` string (e.g.
            ``"anthropic/claude-fable-5"``), a bare Bedrock model id, or ``None`` for the
            harness default (Bedrock Opus 5.5).
        effort: Reasoning effort applied to the resolved model, mapped to each provider's request
            fields. ``"auto"`` (the default) uses the model vendor's default level (what Claude Code,
            Codex, or Gemini CLI run it at; the provider's ``"high"`` otherwise), ``"off"`` turns
            reasoning off, and ``"minimal"``/``"low"``/``"medium"``/``"high"``/``"xhigh"``/``"max"``
            set it explicitly; a level the provider does not offer raises. When ``model`` is a
            ``Model`` or ``ModelRouter`` instance a non-``"auto"`` effort is ignored with a warning
            (configure reasoning on the instance).
        instructions: A domain block appended after the harness contract. Ignored when a full
            ``system_prompt`` is passed via ``agent_kwargs``.
        tools: Consumer tools, added alongside the built-in tools. To expose a specialist ``Agent``
            as a tool, wrap it with ``Agent.as_tool()`` and pass it here. A tool name must be unique
            across all sources (built-in tools, ``tools``, plugins); a collision raises at
            construction. To replace a built-in, drop it first via ``builtin_tools`` so the name is
            free. A connected ``MCPClient`` passed here is always handed to ``subagent`` delegates
            (shared, not reconnected), like the servers loaded from ``mcp_servers``.
        plugins: Consumer SDK plugins, added alongside the built-in plugins (consumer plugins run
            first). Tools a plugin vends take part in the name-collision check, and the plugins reach
            ``subagent`` children too. An ``AgentSkills`` passed here replaces the one the harness
            would add. Plugin *instances* are shared with children, so one that keeps
            per-agent state must keep it in ``agent.state`` (the SDK convention), not on ``self``.
        mcp_servers: MCP servers to connect, given as the standard ``mcpServers`` config: either a
            path to a JSON file or the mapping itself (a flat ``{name: {...}}`` map, or that map under
            an ``mcpServers`` key). Each server's tools are discovered and added to the tool list, and
            the SDK manages connection and lifecycle. A server that fails to start yields no tools
            rather than failing construction; set ``"continue_on_error": false`` on a server to make
            its failure fatal. Each server's tools are prefixed with its name by default
            (``<server>_<tool>``) so servers don't clash; set a server's ``"prefix"`` to override, or
            ``"prefix": ""`` to opt out.
        builtin_tools: Which built-in tools to enable, as a list or a mapping. A **list pins** exactly
            the names given (``[]`` disables them all). A **mapping edits** the harness's default set:
            ``False`` removes a tool, ``True`` adds one, and a config dict adds *and* configures it;
            the ``"*"`` key (default ``True``) is the starting set, written ``False`` to start from
            nothing: ``{"subagent": False}`` is the defaults minus one, ``{"*": False, "read": True}``
            a pin. The default set is ``["shell", "read", "write", "edit", "web_fetch", "web_search",
            "programmatic_tool_caller", "subagent"]``.
            ``web_fetch`` fetches a URL and answers a prompt about it via a small summarizer model,
            keeping the raw page out of the main context; ``{"web_fetch": {"model": ...}}`` picks that
            model (a ``Model``/``ModelRouter`` instance or ``"provider/name"`` string; the default is the
            small fast model of the main agent's provider so credentials align), and ``{"web_fetch":
            {"transport": "direct"}}`` fetches from the harness process instead of running ``curl`` in the
            agent's sandbox (the default, ``"curl"``).
            ``web_search`` turns on the model provider's native web search (OpenAI, Anthropic, Google,
            GPT-5, GPT-6, and Daybreak models on bedrock-mantle), or a tool backed by Amazon Bedrock
            AgentCore web search on other Bedrock models. Elsewhere (another provider's ``Model``
            instance) it is off, and naming it there raises. ``{"web_search": "exa"}``
            instead gives the model a ``web_search`` tool backed by Exa's hosted search on any model,
            a third party that receives the queries (keyless; ``EXA_API_KEY`` lifts its rate limit).
            ``programmatic_tool_caller`` lets the model orchestrate its other tools by writing Python
            that runs in a Monty sandbox (no filesystem, network, or process access; only the other
            tools are reachable), returning only what the code prints.
            ``subagent`` delegates a self-contained subtask to a child agent built through this same
            factory, so the child is a full harness member: it inherits the model, built-in tools,
            built-in plugins, skills, interventions, and the consumer ``plugins`` and ``hooks`` passed
            here (the gate and any policy plugins/hooks reach the delegate too), plus the consumer
            ``tools`` (narrowable — the delegate may be granted a subset). By default the model picks
            the ``generalist`` role, may write an ad-hoc role prompt, and may narrow the tool set
            (never widen it). Delegation depth is bounded, so a child eventually cannot delegate
            further. For a fully configured delegation tool (custom roles, model tiers, fixed
            prompts), build one with ``make_subagent`` and pass it via ``tools`` with ``subagent``
            dropped from ``builtin_tools``.
        background_tasks: SDK Background Tasks policy. The ``subagent`` tool always runs in the
            background; by default, the model may choose background execution for any other
            compatible tool. The invocation waits for completion and continues with the result.
            Pass ``False`` to disable Background Tasks, or provide a policy to control other tools,
            concurrency, completion, and timeouts.
        caching: Enables prompt caching to save cost and latency where the provider supports it.
            Bedrock, Anthropic direct, OpenAI, and bedrock-mantle receive an SDK cache config; Gemini
            and litellm cache automatically server-side. Defaults to on. ``False``/``None`` turns
            off what the harness configures, and has no effect where caching is automatic. Explicitly
            enabling caching (``"auto"`` or ``True``) on a provider without it raises; on a pre-built
            ``Model`` instance it is ignored with a warning (configure it on the instance). Any other
            value raises.
        context_manager: The SDK's ``Agent(context_manager=)`` option: ``"auto"`` (the default) or
            ``"agentic"`` for an SDK preset, a ``ContextManagerConfig`` dict or a ``ContextManager``
            instance for a custom pipeline, or ``False``/``None`` to disable it. The presets offload
            large tool results out of context (a preview and reference are kept) so the agent can run
            longer before compacting; the model reads a result back with ``retrieve_context``.
        session: File-backed conversation persistence, on by default. ``True`` (or ``{}``) snapshots
            the run under a fresh random id in ``./.agent/sessions`` via a ``SnapshotSessionManager``;
            ``{"id": ..., "dir": ...}`` picks the id and/or root directory; a ``SessionManager``
            instance is used verbatim (pass ``storage`` with it, or offloaded artifacts are embedded in its
            snapshots); ``False``/``None`` disables it (the conversation and offloaded artifacts stay in
            memory).
            This does not auto-resume across runs: with no ``id`` a new run starts a new session. To
            continue a previous conversation, read the minted id off the returned agent
            (``agent.session_id``) and pass it back as ``session={"id": ...}`` on the next run. An
            explicit ``session_manager`` in ``agent_kwargs`` takes precedence.
        skills: Agent Skills loaded via the SDK's ``AgentSkills`` plugin for progressive disclosure.
            ``True`` (the default) loads ``./.agent/skills`` when that directory exists and is
            otherwise a no-op; the SDK's ``SkillSources`` (a skill dir, a parent dir of skills, a
            ``SKILL.md``, an ``https://`` URL, or a parsed ``Skill``, single or in a list) is passed
            through untouched, so the SDK warns about a missing path; an ``AgentSkills`` instance is
            used verbatim; ``False``/``None`` disables skills. Filesystem sources are read through the
            agent's sandbox when there is one. An ``AgentSkills`` in ``plugins`` wins.
        memory: File-backed long-term memory, on by default. When enabled, the agent distills durable
            facts into markdown files, searches them before each user turn, and folds the top matches into
            context; persistence is independent of any session, so memory survives across sessions.
            ``True`` (or ``{}``) uses a file store under ``./.agent/memory``; ``{"dir": ...}`` moves it;
            ``{"stores": [...]}`` swaps in your own store(s) under the harness's memory policy (injection on,
            ``search_memory`` on, no ``add_memory`` tool), which a ``subagent`` delegate shares
            read-only; a ``MemoryManager`` instance is used verbatim and not forwarded to delegates;
            ``False``/``None`` disables it. An explicit ``memory_manager`` in ``agent_kwargs`` takes
            precedence. Extraction runs asynchronously every few turns on a small model, so a short run
            may end before the first extraction fires; scope the agent with ``async with agent:`` to
            run its shutdown on exit, or call ``agent.shutdown()`` (``await agent.shutdown_async()``
            from async code) at your shutdown boundary, to persist what's pending.
        builtin_plugins: Names of the built-in feature plugins to enable. Defaults to
            ``["environment"]``, which injects the platform, date, working directory, and the
            project's ``AGENTS.md`` (plus links to nearby ``AGENTS.md``/``README.md`` files) before
            each user turn. ``todos`` is opt-in: it adds a ``todo_write`` tool that tracks multi-step
            work and re-surfaces the list before each step. Pass ``[]`` to disable them all.
        interventions: Gate tool calls behind approval or a policy; defaults to ``None`` (off —
            every call runs). Accepts a preset (``"ask"`` approves every call, ``"smart"`` lets the
            SDK's LLM risk classifier flag risky ones), a natural-language policy used as that
            classifier's prompt, a ``.cedar`` policy file (needs ``strands-agents[cedar]``), a
            ``HumanInTheLoop``/``CedarAuthorization`` instance for full control, or a list layering a
            Cedar policy with one human gate. Sugar over the SDK's handlers; a ``subagent`` child
            inherits the policy so a delegate cannot bypass it.
    """
    setup_telemetry()

    enabled_tools = _normalize_builtin_tools(builtin_tools)
    session_option = _session_config(session)
    memory_option = _memory_config(memory)
    # Explicit when the caller named web_search themselves (a list containing it, or a mapping key).
    web_search_explicit = (
        "web_search" in builtin_tools if isinstance(builtin_tools, Mapping) else builtin_tools is not None
    )
    web_search = _web_search_mode(enabled_tools["web_search"], web_search_explicit, model)
    if web_search is None:
        # Off, or default-on but unavailable here: forward it off so a child with the same model stays quiet.
        enabled_tools["web_search"] = False
    elif not web_search_explicit:
        # Forward the default as a default, so a child on a model without native search warns, not raises.
        del enabled_tools["web_search"]

    caching_explicit = caching is not _UNSET
    if caching_explicit:
        _check_caching(caching)
    caching_on = bool(defaults.DEFAULT_CACHING) if not caching_explicit else bool(caching)
    resolved_model = resolve_model(
        model,
        defaults.DEFAULT_MODEL,
        effort,
        web_search=web_search == "native",
        caching=caching_on,
        caching_explicit=caching_explicit,
    )

    if "system_prompt" not in agent_kwargs:
        agent_kwargs["system_prompt"] = build_system_prompt(instructions)

    consumer_plugins = list(plugins or [])
    # Hooks and the sandbox stay in agent_kwargs (the harness adds none) but are forwarded so subagent children
    # run under them too.
    consumer_hooks = list(agent_kwargs.get("hooks") or [])
    consumer = list(tools or [])
    # MCP clients are tool providers the SDK connects at load time; loaded ones join `tools` as consumer tools.
    if mcp_servers:
        consumer += MCPClient.load_servers(mcp_servers, continue_on_error=True, prefix_with_server_name=True)

    # An explicit ``memory_manager`` (or a ``MemoryManager`` passed as ``memory``) wins over the harness's memory
    # wiring and is not forwarded: a delegate shares harness-built stores read-only or gets none.
    memory_manager = agent_kwargs.pop("memory_manager", None)
    if memory_manager is None and isinstance(memory_option, MemoryManager):
        memory_manager = memory_option
    # ``{}`` is on (the harness's defaults) even though it is falsy; ``_memory_config`` maps off to ``None``.
    child_memory: Literal[False] | MemoryConfig = (
        False if memory_option is None or memory_manager is not None else memory_option
    )

    # What build_default_subagent rebuilds a child from: this call's keyword arguments, with ``builtin_tools``
    # normalized and ``session`` forced off so a throwaway delegate never persists session state.
    parent_config: dict[str, Any] = {
        "model": model,
        "effort": effort,
        "caching": caching,
        "context_manager": context_manager,
        "builtin_tools": enabled_tools,
        "background_tasks": background_tasks,
        "builtin_plugins": builtin_plugins,
        "skills": skills,
        "memory": child_memory,
        "session": False,
        "interventions": interventions,
        "plugins": consumer_plugins,
        "hooks": consumer_hooks,
        "tools": consumer,
        "sandbox": agent_kwargs.get("sandbox"),
    }

    builtin = _select_builtin_tools(
        {**enabled_tools, "web_search": web_search in ("exa", "agentcore")}, _builtin_tools(parent_config, web_search)
    )
    context_enabled = context_manager is not None and context_manager is not False
    # The SDK's Agent rejects a bare config dict; build the instance from it here.
    if isinstance(context_manager, Mapping):
        agent_kwargs["context_manager"] = ContextManager(**context_manager)
    else:
        agent_kwargs["context_manager"] = context_manager if context_enabled else False

    session_manager = agent_kwargs.pop("session_manager", None)
    if session_manager is None:
        if isinstance(session_option, SessionManager):
            session_manager = session_option
        elif session_option is not None:
            session_id = session_option.get("id")
            resolved_id = _sanitize_session_id(session_id) if session_id else uuid.uuid4().hex[:8]
            session_storage = LocalFileStorage(session_option.get("dir") or defaults.DEFAULT_SESSION_DIR)
            session_manager = SnapshotSessionManager(resolved_id, storage=session_storage, save_latest_on="message")
            # The context manager's stash goes to files, not into the snapshot rewritten on every message.
            # Sharing the session's root is safe because storage namespaces each subsystem (``session/``,
            # ``context/``).
            if agent_kwargs.get("storage") is None:
                agent_kwargs["storage"] = session_storage

    # Assemble plugins before the collision check so plugin-vended tools are checked too; consumer
    # plugins stay first so the tail is the harness's own.
    all_plugins: list[Any] = list(consumer_plugins)

    if not _has_skills(all_plugins):
        skills_plugin = _skills_plugin(skills)
        if skills_plugin is not None:
            all_plugins.append(skills_plugin)

    all_plugins.extend(_select_builtin_plugins(builtin_plugins, all_plugins))
    harness_plugins = all_plugins[len(consumer_plugins) :]

    # Memory is built from ``memory`` when on and nothing explicit was given. A ``MemoryManager``
    # instance already carries its resolved tools (``search_memory`` by default); a bare config does
    # not, so only an instance can be pre-flighted for name collisions here.
    if memory_manager is None and child_memory is not False:
        memory_manager = resolve_memory(
            stores=child_memory.get("stores"),
            model=model,
            memory_dir=child_memory.get("dir") or defaults.DEFAULT_MEMORY_DIR,
            web_fetch_model=_builtin_tool_config(enabled_tools, "web_fetch").get("model"),
        )
    memory_tools = memory_manager.tools if isinstance(memory_manager, MemoryManager) else []

    _check_name_collisions(
        ("a built-in tool", True, builtin),
        ("tools", False, consumer),
        ("a built-in plugin", True, _plugin_tools(harness_plugins)),
        ("plugins", False, _plugin_tools(consumer_plugins)),
        ("memory", True, memory_tools),
    )
    # MCP tool names are only known once a client connects, so the pre-flight above skips them. They are
    # namespaced by server (prefix_with_server_name) so cross-server names don't clash, but a server keyed
    # to a built-in name (e.g. ``web`` exposing ``fetch`` -> ``web_fetch``) still can.
    agent_tools = [*builtin, *consumer]
    resolved_background_tasks = _resolve_background_tasks(
        background_tasks,
        [
            candidate
            for candidate in agent_tools
            if isinstance(candidate, AgentTool) and candidate.tool_name in _ALWAYS_BACKGROUND_TOOL_NAMES
        ],
    )

    agent = Agent(
        model=resolved_model,
        tools=agent_tools,
        plugins=all_plugins,
        background_tasks=resolved_background_tasks,
        session_manager=session_manager,
        memory_manager=memory_manager,
        interventions=resolve_interventions(interventions),
        **agent_kwargs,
    )
    _drop_sandbox_tools(agent)
    return agent"""Serializable harness configuration shared with TypeScript and exported projects."""

from __future__ import annotations

import importlib
import importlib.util
import json
import logging
import operator
import os
import re
import sys
from collections.abc import Callable
from copy import deepcopy
from functools import reduce
from pathlib import Path
from types import ModuleType
from typing import Annotated, Any, Literal

from pydantic import (
    AfterValidator,
    BaseModel,
    BeforeValidator,
    ConfigDict,
    Field,
    JsonValue,
    RootModel,
    SkipValidation,
    TypeAdapter,
    ValidationError,
    model_validator,
)
from pydantic.alias_generators import to_camel
from pydantic_core import PydanticCustomError

from strands_harness import defaults
from strands_harness.types.agent import BuiltinPluginName, BuiltinToolName, Effort, WebFetchTransport

__all__ = [
    "DEFAULT_HARNESS_AGENT_CONFIG",
    "define_harness_agent_config",
    "harness_agent_kwargs_from_config",
    "normalize_harness_agent_config",
]

logger = logging.getLogger(__name__)

DEFAULT_HARNESS_AGENT_CONFIG: dict[str, Any] = {
    "name": "Strands harness",
    "description": "",
    "instructions": "",
    "model": defaults.DEFAULT_MODEL,
    "modelModule": None,
    "effort": defaults.DEFAULT_EFFORT,
    "tools": [],
    "subagents": [],
    "mcpServers": {},
    "builtinTools": list(defaults.DEFAULT_BUILTIN_TOOLS),
    "caching": True,
    "contextManager": defaults.DEFAULT_CONTEXT_MANAGER,
    "session": True,
    "skills": True,
    "memory": True,
    "memoryStores": [],
    "plugins": [],
    "builtinPlugins": list(defaults.DEFAULT_BUILTIN_PLUGINS),
    "interventions": None,
    "interventionModules": [],
    "sandbox": None,
    "agentConfigModules": {},
    "dependencies": {"typescript": {}, "python": []},
    "agentConfig": {},
}


def define_harness_agent_config(config: dict[str, Any] | None = None) -> dict[str, Any]:
    """Fill a partial portable config with the harness defaults."""
    return normalize_harness_agent_config({**deepcopy(DEFAULT_HARNESS_AGENT_CONFIG), **(config or {})})


def normalize_harness_agent_config(value: object) -> dict[str, Any]:
    """Validate and normalize a JSON-compatible harness definition.

    Normalizing also folds JSON-only spellings into their kwargs form: ``contextManager: "off"`` is ``False``.
    """
    if not isinstance(value, dict):
        raise ValueError("agent config must be an object.")
    unknown = sorted(set(value) - set(DEFAULT_HARNESS_AGENT_CONFIG))
    if unknown:
        logger.warning("Ignoring unknown agent config keys: %s.", ", ".join(unknown))
    config = {
        **DEFAULT_HARNESS_AGENT_CONFIG,
        **{key: item for key, item in value.items() if key in DEFAULT_HARNESS_AGENT_CONFIG},
    }
    try:
        parsed = _HarnessAgentConfig.model_validate(config)
    except ValidationError as error:
        raise ValueError(_describe(error, config)) from error
    # Every top-level key is set by the merge above; nested objects keep only the keys the config spelled out.
    return parsed.model_dump(by_alias=True, exclude_unset=True)


def _describe(error: ValidationError, config: dict[str, Any]) -> str:
    """One line per problem, located by its camelCase config path (``builtinTools.shell.description``).

    Each location is walked against ``config`` so only real keys and indexes survive: pydantic tags
    ``JsonValue`` union members into the path (``agentConfig.x.float``), and those tags are dropped. The
    one segment that is legitimately absent from the input is the name of a missing required key.
    """
    lines = []
    for item in error.errors(include_url=False):
        path: list[str] = []
        node: Any = config
        for part in item["loc"]:
            if (isinstance(node, dict) and part in node) or (
                isinstance(node, list) and isinstance(part, int) and 0 <= part < len(node)
            ):
                node = node[part]
            elif item["type"] != "missing":
                continue
            path.append(str(part))
        lines.append(f"{'.'.join(path)}: {item['msg']}" if path else item["msg"])
    return "\n".join(lines)


def harness_agent_kwargs_from_config(value: object, base_dir: str | Path = ".") -> dict[str, Any]:
    """Load executable references and convert portable config to ``create_harness`` kwargs.

    Local multi-file modules must use regular ``__init__.py`` packages and explicit relative imports.
    Bare imports use Python's normal import path; project directories are not added to ``sys.path``.
    """
    config = normalize_harness_agent_config(value)
    root = Path(base_dir).resolve()
    tools = _load_many(config["tools"], root)
    subagents = _load_many(config["subagents"], root, invoke=True)
    plugins = _load_many(config["plugins"], root)
    stores = _load_many(config["memoryStores"], root)
    sandbox = _load_optional(config["sandbox"], root)
    model = _load_optional(config["modelModule"], root)
    interventions = _load_many(config["interventionModules"], root)
    agent_config_modules = {
        key: _load_reference(reference, root) for key, reference in config["agentConfigModules"].items()
    }
    kwargs = deepcopy(config["agentConfig"])
    kwargs.update(agent_config_modules)
    kwargs.update(
        {
            "name": config["name"],
            "model": config["model"] if model is None else model,
            "effort": config["effort"],
            "context_manager": config["contextManager"],
            "session": _session_kwarg(config["session"], root),
            "skills": _skills_kwarg(config["skills"], root),
            "memory": _memory_kwarg(config["memory"], stores, root),
        }
    )
    builtin_tools = _builtin_tools_kwarg(config["builtinTools"], root)
    if builtin_tools is not None:
        kwargs["builtin_tools"] = builtin_tools
    if not config["caching"]:
        kwargs["caching"] = False
    if config["builtinPlugins"] != list(defaults.DEFAULT_BUILTIN_PLUGINS):
        kwargs["builtin_plugins"] = config["builtinPlugins"]
    if config["description"]:
        kwargs["description"] = config["description"]
    if config["instructions"]:
        kwargs["instructions"] = config["instructions"]
    # Specialist agents declared as ``subagents`` module refs are wired like any tool: each is exposed
    # via ``Agent.as_tool()`` and appended to ``tools`` (the harness has no separate subagents param).
    tools = [*tools, *(agent.as_tool() for agent in subagents)]
    if tools:
        kwargs["tools"] = tools
    if config["mcpServers"]:
        kwargs["mcp_servers"] = _python_mcp_servers(
            _expand_env(_resolve_mcp_working_directories(_mcp_server_map(config["mcpServers"], root), root))
        )
    if plugins:
        kwargs["plugins"] = plugins
    configured_interventions = (
        config["interventions"]
        if isinstance(config["interventions"], list)
        else [config["interventions"]]
        if config["interventions"]
        else []
    )
    intervention_values = [
        _resolve_path(value.strip(), root) if value.strip().endswith(".cedar") else value
        for value in configured_interventions
    ]
    intervention_values.extend(interventions)
    if intervention_values:
        kwargs["interventions"] = intervention_values[0] if len(intervention_values) == 1 else intervention_values
    if sandbox is not None:
        kwargs["sandbox"] = sandbox
    return kwargs


def _one_of(message: str, *branches: tuple[type | Callable[[object], bool], Any]) -> Any:
    """Union of ``branches``, picked by input shape (a type or a predicate); no match raises ``message``.

    Hand-rolled because pydantic's unions report a failed value once per member and tag error paths with the
    member's name (``session.SessionConfig.id``); a callable ``Discriminator`` still leaks its tag and warns on
    dump. ``SkipValidation`` on the union itself keeps the matched branch validated exactly once.
    """
    adapters = [(shape, TypeAdapter(annotation)) for shape, annotation in branches]

    def validate(value: object) -> object:
        for shape, adapter in adapters:
            if isinstance(value, shape) if isinstance(shape, type) else shape(value):
                return adapter.validate_python(value, strict=True)
        raise PydanticCustomError("shape", message)

    union = reduce(operator.or_, (annotation for _, annotation in branches))
    return Annotated[union, SkipValidation, BeforeValidator(validate)]


def _non_blank_str(message: str = "Input should be a non-empty string") -> Any:
    def validate(value: str) -> str:
        if not value.strip():
            raise PydanticCustomError("string_blank", message)
        return value

    return Annotated[str, AfterValidator(validate)]


def _record(value: Any) -> Any:
    """``dict[str, value]`` whose keys are non-blank, reported against the record rather than the key."""

    def check_keys(record: object) -> object:
        if isinstance(record, dict):
            for key in record:
                if not isinstance(key, str) or not key.strip():
                    raise PydanticCustomError(
                        "dict_key_blank", "Object keys should be non-empty strings, got {key}", {"key": repr(key)}
                    )
        return record

    return Annotated[dict[str, value], BeforeValidator(check_keys)]


def _single_line(value: str) -> str:
    if "\n" in value or "\r" in value:
        raise PydanticCustomError("string_multiline", "Input should not contain line breaks")
    return value


def _off_is_false(value: str) -> str | bool:
    return False if value == "off" else value


def _unique(items: list[Any]) -> list[Any]:
    if len(set(items)) != len(items):
        raise PydanticCustomError("unique_list", "List items should be unique")
    return items


def _positive_number(value: object) -> object:
    if value is not None and (isinstance(value, bool) or not isinstance(value, (int, float)) or value <= 0):
        raise PydanticCustomError("positive_number", "Input should be a positive number or null")
    return value


NonBlankStr = _non_blank_str()
_UNIQUE = AfterValidator(_unique)
_UNSET: Any = None
"""Unset marker for optional keys that must not be explicit null; dumps use ``exclude_unset``."""


class _Model(BaseModel):
    """JSON object in ``config.json``: camelCase keys, no unknown keys, no type coercion.

    Optional keys default to ``_UNSET`` (dumps use ``exclude_unset``); only fields typed ``| None`` accept an
    explicit null.
    """

    model_config = ConfigDict(alias_generator=to_camel, extra="forbid", strict=True, allow_inf_nan=False)


class _JsonObject(RootModel[dict[str, JsonValue]]):
    model_config = ConfigDict(strict=True, allow_inf_nan=False)


class _ModuleRef(_Model):
    """``{kind, module, export?, language?, files?, dependency?}`` pointing at an importable value.

    ``kind`` is filled in by ``_reference`` from the field holding the reference; other keys pass through unchanged.
    """

    model_config = ConfigDict(alias_generator=to_camel, extra="allow", strict=True, allow_inf_nan=False)
    __pydantic_extra__: dict[str, JsonValue]

    kind: str | None = None
    module: NonBlankStr
    export: NonBlankStr = _UNSET
    language: Literal["python", "typescript"] = _UNSET
    files: list[NonBlankStr] = _UNSET
    dependency: NonBlankStr = _UNSET


def _reference(kind: str) -> Any:
    """A ``_ModuleRef`` object whose ``kind`` defaults to, and must be, ``kind``."""

    def expect_kind(reference: _ModuleRef) -> _ModuleRef:
        if "kind" not in reference.model_fields_set:
            reference.kind = kind
        elif reference.kind != kind:
            raise PydanticCustomError("kind", f"Input should be '{kind}'")
        return reference

    return _one_of(
        "Input should be a module reference object", (dict, Annotated[_ModuleRef, AfterValidator(expect_kind)])
    )


_ModelReference = _reference("model")


class _ReadConfig(_Model):
    media: bool = _UNSET


class _ShellConfig(_Model):
    description: NonBlankStr = _UNSET


class _WebFetchConfig(_Model):
    model: _one_of(
        "Input should be a non-empty string or a model module reference", (str, NonBlankStr), (dict, _ModelReference)
    ) = _UNSET
    transport: WebFetchTransport = _UNSET


class _ProgrammaticToolCallerConfig(_Model):
    allowed_tools: list[NonBlankStr] | None = None
    timeout: Annotated[int | float | None, BeforeValidator(_positive_number)] = None


class _SubagentConfig(_Model):
    max_depth: Annotated[int, Field(ge=0)] = _UNSET


_BUILTIN_TOOL_CONFIGS: dict[str, type[_Model]] = {
    "read": _ReadConfig,
    "shell": _ShellConfig,
    "web_fetch": _WebFetchConfig,
    "programmatic_tool_caller": _ProgrammaticToolCallerConfig,
    "subagent": _SubagentConfig,
}
"""Built-ins that take a config object as their ``builtinTools`` value; every other built-in is bool-only."""


def _bool_or(config: type[_Model]) -> Any:
    keys = ", ".join(field.alias or name for name, field in config.model_fields.items())
    return _one_of(f"Input should be a boolean or an object with optional {keys}", (bool, bool), (dict, config))


class _BuiltinToolsMap(BaseModel):
    """``builtinTools`` as edits to the default set: ``"*"`` picks the starting set, each tool a bool or config."""

    model_config = ConfigDict(extra="forbid", strict=True)

    all_tools: bool = Field(default=_UNSET, alias="*")
    shell: _bool_or(_ShellConfig) = _UNSET
    read: bool = _UNSET
    write: bool = _UNSET
    edit: bool = _UNSET
    web_fetch: _bool_or(_WebFetchConfig) = _UNSET
    web_search: _one_of(
        "Input should be a boolean or 'exa'", (bool, bool), (lambda value: value == "exa", Literal["exa"])
    ) = _UNSET
    programmatic_tool_caller: _bool_or(_ProgrammaticToolCallerConfig) = _UNSET
    subagent: _bool_or(_SubagentConfig) = _UNSET


class _SessionConfig(_Model):
    id: NonBlankStr = _UNSET
    dir: NonBlankStr = _UNSET


class _MemoryConfig(_Model):
    dir: NonBlankStr = _UNSET


class _Dependencies(BaseModel):
    """``{typescript: {package: version}, python: [requirement]}``; a missing half defaults to empty."""

    model_config = ConfigDict(strict=True)

    typescript: _record(NonBlankStr)
    python: Annotated[list[Annotated[NonBlankStr, AfterValidator(_single_line)]], _UNIQUE]

    @model_validator(mode="before")
    @classmethod
    def _fill_halves(cls, value: object) -> object:
        return {"typescript": {}, "python": [], **value} if isinstance(value, dict) else value


_MCP_SERVERS_SHAPE = "Input should be an object or a non-empty file path"


class _HarnessAgentConfig(_Model):
    """``DEFAULT_HARNESS_AGENT_CONFIG`` as a schema; every key is required because defaults are merged first."""

    name: NonBlankStr
    description: str
    instructions: str
    model: NonBlankStr
    model_module: _ModelReference | None
    effort: Effort
    tools: list[_reference("tool")]
    subagents: list[_reference("subagent")]
    mcp_servers: _one_of(_MCP_SERVERS_SHAPE, (dict, _JsonObject), (str, _non_blank_str(_MCP_SERVERS_SHAPE)))
    builtin_tools: _one_of(
        "Input should be an array of tool names or an object of per-tool settings",
        (list, Annotated[list[BuiltinToolName], _UNIQUE]),
        (dict, _BuiltinToolsMap),
    )
    caching: bool
    context_manager: _one_of(
        "Input should be one of 'auto', 'agentic', 'off'; false; or a config object",
        (str, Annotated[Literal["auto", "agentic", "off"], AfterValidator(_off_is_false)]),
        (lambda value: value is False, Literal[False]),
        (dict, _JsonObject),
    )
    session: _one_of(
        "Input should be a boolean or an object with optional id and dir", (bool, bool), (dict, _SessionConfig)
    )
    skills: _one_of(
        "Input should be a boolean, a path, or an array of paths",
        (bool, bool),
        (str, NonBlankStr),
        (list, Annotated[list[NonBlankStr], _UNIQUE]),
    )
    memory: _one_of("Input should be a boolean or an object with an optional dir", (bool, bool), (dict, _MemoryConfig))
    memory_stores: list[_reference("memory-store")]
    plugins: list[_reference("plugin")]
    builtin_plugins: Annotated[list[BuiltinPluginName], _UNIQUE]
    interventions: _one_of(
        "Input should be a string, an array of strings, or null",
        (str, NonBlankStr),
        (list, list[NonBlankStr]),
        (type(None), None),
    )
    intervention_modules: list[_reference("intervention")]
    sandbox: _reference("sandbox") | None
    agent_config_modules: _record(_reference("agent-config"))
    dependencies: _Dependencies
    agent_config: _JsonObject


def _builtin_tools_kwarg(value: list[str] | dict[str, Any], root: Path) -> list[str] | dict[str, Any] | None:
    if isinstance(value, list):
        # The portable default spells out today's set; leave it to the factory so the mapping stays "defaults".
        return None if value == list(defaults.DEFAULT_BUILTIN_TOOLS) else list(value)
    resolved: dict[str, Any] = {}
    for name, setting in value.items():
        if isinstance(setting, dict):
            fields = {field.alias or key: key for key, field in _BUILTIN_TOOL_CONFIGS[name].model_fields.items()}
            setting = {fields[key]: item for key, item in setting.items()}
            if isinstance(setting.get("model"), dict):
                setting["model"] = _load_reference(setting["model"], root)
        resolved[name] = setting
    return resolved


def _session_kwarg(value: bool | dict[str, Any], root: Path) -> bool | dict[str, Any]:
    if isinstance(value, bool):
        return value
    session = dict(value)
    if "dir" in session:
        session["dir"] = _resolve_path(session["dir"], root)
    return session


def _skills_kwarg(value: bool | str | list[str], root: Path) -> bool | str | list[str]:
    if isinstance(value, bool):
        return value
    if isinstance(value, str):
        return _resolve_skill_source(value, root)
    return [_resolve_skill_source(item, root) for item in value]


def _resolve_skill_source(value: str, root: Path) -> str:
    return value if value.startswith(("http://", "https://")) else _resolve_path(value, root)


def _memory_kwarg(value: bool | dict[str, Any], stores: list[Any], root: Path) -> bool | dict[str, Any]:
    if value is False:
        return False
    memory: dict[str, Any] = {} if value is True else dict(value)
    if "dir" in memory:
        memory["dir"] = _resolve_path(memory["dir"], root)
    if stores:
        memory["stores"] = stores
    return memory or True


def _load_many(references: list[dict[str, Any]], root: Path, *, invoke: bool = False) -> list[Any]:
    values: list[Any] = []
    for reference in references:
        value = _load_reference(reference, root)
        if invoke and callable(value):
            value = value()
        values.extend(value if isinstance(value, list) else [value])
    return values


def _load_optional(reference: dict[str, Any] | None, root: Path) -> Any:
    return None if reference is None else _load_reference(reference, root)


def _load_reference(reference: dict[str, Any], root: Path) -> Any:
    if reference.get("language") == "typescript" or Path(reference["module"]).suffix in {
        ".js",
        ".jsx",
        ".mjs",
        ".cjs",
        ".ts",
        ".tsx",
    }:
        raise ValueError(f"Cannot load TypeScript module {reference['module']!r} in the Python runtime.")
    module_name = reference["module"]
    module = _load_module(module_name, root)
    export = reference.get("export", "default")
    if export == "default" and not hasattr(module, "default"):
        export = "agent" if reference.get("kind") == "subagent" and hasattr(module, "agent") else export
    if not hasattr(module, export):
        raise ValueError(f"Module {module_name!r} does not export {export!r}.")
    return getattr(module, export)


def _load_module(module: str, root: Path) -> ModuleType:
    if module.startswith(".") or os.path.isabs(module):
        path = Path(_resolve_path(module, root)).resolve()
        if path.is_dir():
            path /= "__init__.py"
        package = path.parent.parent if path.name == "__init__.py" else path.parent
        if (package / "__init__.py").is_file():
            parent = _load_module(str(package / "__init__.py"), root)
            name = path.parent.name if path.name == "__init__.py" else path.stem
            return importlib.import_module(f"{parent.__name__}.{name}")
        # Private package names isolate projects without shadowing installed packages.
        name = f"_strands_project_{abs(hash(path))}"
        if name in sys.modules:
            return sys.modules[name]
        spec = importlib.util.spec_from_file_location(name, path)
        if spec is None or spec.loader is None:
            raise ValueError(f"Cannot load Python module {module!r}.")
        loaded = importlib.util.module_from_spec(spec)
        sys.modules[name] = loaded
        try:
            spec.loader.exec_module(loaded)
        except BaseException:
            sys.modules.pop(name, None)
            raise
        return loaded
    return importlib.import_module(module)


def _resolve_path(value: str, root: Path) -> str:
    path = Path(value).expanduser()
    return str(path if path.is_absolute() else root / path)


def _expand_env(value: Any) -> Any:
    if isinstance(value, str):

        def replace(match: re.Match[str]) -> str:
            name = match.group(1)
            resolved = os.environ.get(name)
            if resolved is None:
                raise ValueError(f"Environment variable {json.dumps(name)} is not set.")
            return resolved

        return re.sub(
            r"\$\{(?:env:)?([A-Za-z_][A-Za-z0-9_]*)\}",
            replace,
            value,
        )
    if isinstance(value, list):
        return [_expand_env(item) for item in value]
    if isinstance(value, dict):
        return {key: _expand_env(item) for key, item in value.items()}
    return value


def _python_mcp_servers(servers: dict[str, Any]) -> dict[str, Any]:
    renamed = {
        "continueOnError": "continue_on_error",
        "toolFilters": "tool_filters",
        "clientId": "client_id",
        "clientSecret": "client_secret",
    }

    def convert(value: Any) -> Any:
        if isinstance(value, list):
            return [convert(item) for item in value]
        if isinstance(value, dict):
            if "tasksConfig" in value:
                raise ValueError("The Python harness does not support MCP tasksConfig.")
            return {renamed.get(key, key): convert(item) for key, item in value.items()}
        return value

    return convert(servers)


def _resolve_mcp_working_directories(servers: dict[str, Any], root: Path) -> dict[str, Any]:
    resolved: dict[str, Any] = {}
    for name, server in servers.items():
        if not isinstance(server, dict) or not isinstance(server.get("command"), str):
            resolved[name] = server
            continue
        configured = server.get("cwd")
        resolved[name] = {
            **server,
            "cwd": _resolve_path(configured, root) if isinstance(configured, str) else str(root),
        }
    return resolved


def _mcp_server_map(value: dict[str, Any] | str, root: Path) -> dict[str, Any]:
    if isinstance(value, str):
        path = Path(_resolve_path(value, root))
        try:
            loaded = json.loads(path.read_text())
        except (OSError, json.JSONDecodeError) as error:
            raise ValueError(f"MCP config {value!r} must be valid JSON.") from error
        if not isinstance(loaded, dict):
            raise ValueError(f"MCP config {value!r} must contain a server map.")
        value = loaded
    nested = value.get("mcpServers")
    if nested is None:
        return value
    if not isinstance(nested, dict):
        raise ValueError("mcpServers must contain a server map.")
    return nested"""Default configuration for the harness."""

from strands_harness.types.agent import BuiltinPluginName, BuiltinToolName

DEFAULT_MODEL = "bedrock/global.anthropic.claude-opus-5-5"

DEFAULT_EFFORT = "auto"

DEFAULT_CONTEXT_MANAGER = "auto"

DEFAULT_CACHING = "auto"

BUILTIN_TOOL_NAMES: tuple[BuiltinToolName, ...] = (
    "shell",
    "read",
    "write",
    "edit",
    "web_fetch",
    "web_search",
    "programmatic_tool_caller",
    "subagent",
)
"""Every built-in tool name, in the order the harness registers them."""

DEFAULT_BUILTIN_TOOLS: tuple[BuiltinToolName, ...] = BUILTIN_TOOL_NAMES
"""Built-in tools enabled when ``builtin_tools`` is omitted (``web_search`` only where the model has search)."""

BUILTIN_PLUGIN_NAMES: tuple[BuiltinPluginName, ...] = ("todos", "environment")
"""Every built-in plugin name."""

DEFAULT_BUILTIN_PLUGINS: tuple[BuiltinPluginName, ...] = ("environment",)
"""Built-in plugins enabled when ``builtin_plugins`` is omitted (``todos`` is opt-in)."""

DEFAULT_SUBAGENT_MAX_DEPTH = 2

DEFAULT_SESSION_DIR = "./.agent/sessions"

DEFAULT_SKILLS_DIR = "./.agent/skills"

DEFAULT_MEMORY_DIR = "./.agent/memory""""Resolve the harness's ``interventions`` sugar into SDK intervention handlers.

The harness's ``interventions`` option accepts a preset name, a natural-language policy, a Cedar policy
file, an SDK handler instance, or a list of these, and coerces them into the handlers that
``Agent(interventions=...)`` expects. A raw handler instance passes through untouched, so anything
the presets don't cover (a Slack ``ask`` callback, a Cedar principal resolver, custom trust rules)
stays reachable by constructing the SDK handler yourself.

The string grammar is deterministic — no content sniffing:

- a preset keyword (``off``/``ask``/``smart``) maps to a ``HumanInTheLoop`` config,
- a path ending in ``.cedar`` loads a ``CedarAuthorization`` policy,
- any other string is a natural-language risk policy: it becomes the LLM risk classifier's prompt.

Inline Cedar policy text is intentionally *not* auto-detected — it is indistinguishable from prose,
so pass ``CedarAuthorization(policies=...)`` directly for that.
"""

from __future__ import annotations

from collections.abc import Callable
from typing import Any, Literal

from strands.interventions import InterventionHandler
from strands.vended_interventions.hitl import HumanInTheLoop, LLMClassifierConfig

InterventionValue = str | InterventionHandler
InterventionsOption = InterventionValue | list[InterventionValue] | None

# How a preset collects approval: the SDK's ``"stdio"``, a custom callback, or interrupt/resume.
InterventionAsk = Literal["stdio"] | Callable[..., Any] | None


def _cedar_handler(policies: str) -> InterventionHandler:
    try:
        from strands.vended_interventions.cedar import CedarAuthorization
    except ImportError as e:
        raise ValueError(
            f"Cedar policy {policies!r} needs the optional cedar dependency. "
            "Install it with: pip install 'strands-agents[cedar]'."
        ) from e
    return CedarAuthorization(policies=policies)


def _resolve_one(value: InterventionValue, ask: InterventionAsk) -> InterventionHandler | None:
    if isinstance(value, InterventionHandler):
        return value
    if not isinstance(value, str):
        raise ValueError(
            f"Invalid interventions value {value!r}; expected a preset name, a policy string, or a handler instance."
        )
    text = value.strip()
    if text == "off":
        return None
    if text == "ask":
        return HumanInTheLoop(ask=ask)
    if text == "smart":
        return HumanInTheLoop(classifier=True, ask=ask)
    # ``.cedar`` suffix only: the SDK loader treats a non-``.cedar`` string as inline policy, and
    # sniffing file existence would misroute a prose policy that happened to match a filename.
    if text.endswith(".cedar"):
        return _cedar_handler(text)
    # Natural-language policy: the LLM risk classifier judges each call against this prompt and
    # escalates a flagged one for approval — like ``smart``, but with your own rubric.
    return HumanInTheLoop(classifier=LLMClassifierConfig(system_prompt=value), ask=ask)


def _check_handler_collisions(handlers: list[InterventionHandler]) -> None:
    """Raise if two handlers share a name — the SDK registers at most one per ``name``, so a second
    would silently win or be dropped. Different kinds (a Cedar policy plus one human-approval preset)
    have different names and coexist; two of the same kind collide."""
    seen: set[str] = set()
    for handler in handlers:
        if handler.name in seen:
            raise ValueError(
                f"Two interventions share the handler name {handler.name!r}, but an agent registers at "
                "most one per name. Layer different kinds (e.g. a Cedar policy plus one human-approval "
                "preset), not two of the same kind."
            )
        seen.add(handler.name)


def resolve_interventions(
    value: InterventionsOption,
    *,
    ask: InterventionAsk = None,
) -> list[InterventionHandler]:
    """Coerce the ``interventions`` sugar into a list of SDK handlers. ``None``/``"off"`` yield ``[]``."""
    if value is None:
        return []
    values = value if isinstance(value, list) else [value]
    handlers = [handler for v in values if (handler := _resolve_one(v, ask)) is not None]
    _check_handler_collisions(handlers)
    return handlers"""Default configuration for the harness."""

from strands_harness.types.agent import BuiltinPluginName, BuiltinToolName

DEFAULT_MODEL = "bedrock/global.anthropic.claude-opus-5-5"

DEFAULT_EFFORT = "auto"

DEFAULT_CONTEXT_MANAGER = "auto"

DEFAULT_CACHING = "auto"

BUILTIN_TOOL_NAMES: tuple[BuiltinToolName, ...] = (
    "shell",
    "read",
    "write",
    "edit",
    "web_fetch",
    "web_search",
    "programmatic_tool_caller",
    "subagent",
)
"""Every built-in tool name, in the order the harness registers them."""

DEFAULT_BUILTIN_TOOLS: tuple[BuiltinToolName, ...] = BUILTIN_TOOL_NAMES
"""Built-in tools enabled when ``builtin_tools`` is omitted (``web_search`` only where the model has search)."""

BUILTIN_PLUGIN_NAMES: tuple[BuiltinPluginName, ...] = ("todos", "environment")
"""Every built-in plugin name."""

DEFAULT_BUILTIN_PLUGINS: tuple[BuiltinPluginName, ...] = ("environment",)
"""Built-in plugins enabled when ``builtin_plugins`` is omitted (``todos`` is opt-in)."""

DEFAULT_SUBAGENT_MAX_DEPTH = 2

DEFAULT_SESSION_DIR = "./.agent/sessions"

DEFAULT_SKILLS_DIR = "./.agent/skills"

DEFAULT_MEMORY_DIR = "./.agent/memory""""Model resolution from ``provider/name`` strings, with per-provider reasoning config.

Consumers pass a ready ``Model`` instance, a ``"provider/name"`` string, a bare Bedrock model
id, or ``None`` for the harness default. Every provider uses its real model ids directly. The
``effort`` level is mapped to each provider's own request fields here, so the caller sets one
value regardless of provider.

Prompt caching is requested via ``caching`` and reaches the provider one of two ways: the harness
passes an SDK cache config to Bedrock and Anthropic direct (cache points plus cached tool
definitions) and to OpenAI and bedrock-mantle (a per-session cache key, plus cache points on
models that take them), while Gemini and litellm cache automatically server-side (Gemini on models
2.5 and newer; litellm through its OpenAI-compatible backend). Only a pre-built ``Model`` or
``ModelRouter`` instance can't be honored (its provider is unknown), so a warning is logged.
"""

from __future__ import annotations

import json
import logging
import os
import re
import sys
from collections.abc import Callable
from importlib import resources
from typing import Any, Literal, NamedTuple

from strands.models import BedrockModel, Model, ModelRouter

from strands_harness import defaults
from strands_harness.types.agent import Effort

logger = logging.getLogger(__name__)

_ANTHROPIC_MAX_TOKENS = 32_000
# Claude calls the search directly (not from code execution), so results come back as citations
# and the tool works on every Claude model, not only those with programmatic tool calling. The
# type is a dated version; the current ones are listed at
# https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-search-tool
_ANTHROPIC_WEB_SEARCH = {"type": "web_search_20260318", "name": "web_search", "allowed_callers": ["direct"]}


_VERSION_SUFFIX = re.compile(r"-(?:v\d+(?::\d+)?|\d+:\d+)$")
_DATE_SUFFIX = re.compile(r"[-@]\d{8}$")
# The shared model info (``shared/model-info.json``); hatch_build.py copies it into the package.
_MODELS: dict[str, dict[str, Any]] = json.loads(
    resources.files("strands_harness").joinpath("model_info.json").read_text(encoding="utf-8")
)["models"]


def _lookup_model(model_id: str) -> dict[str, Any]:
    """The model's entry, matched by the SDK's rule (version suffix, date, leading segments); empty when unknown."""
    candidate = model_id
    while True:
        unversioned = _VERSION_SUFFIX.sub("", candidate)
        for key in (candidate, unversioned, _DATE_SUFFIX.sub("", unversioned)):
            if key in _MODELS:
                return _MODELS[key]
        dot_index = candidate.find(".")
        if dot_index == -1:
            return {}
        candidate = candidate[dot_index + 1 :]


def _claude_max_tokens(model_id: str) -> int:
    return _lookup_model(model_id).get("limits", {}).get("maxOutputTokens") or _ANTHROPIC_MAX_TOKENS


# Small, fast model per provider for the web_fetch summarizer. Keyed by the main agent's provider
# so the summarizer shares its credentials. Kept byte-identical with ``_WEB_FETCH_MODELS`` in the
# TypeScript ``models.ts``.
_WEB_FETCH_MODELS = {
    "bedrock": "global.anthropic.claude-haiku-4-5-20251001-v1:0",
    "bedrock-mantle": "openai.gpt-5.6-luna",
    "anthropic": "claude-haiku-4-5-20251001",
    "openai": "gpt-5.6-luna",
    "google": "gemini-3.5-flash",
}

# Cross-region inference profile prefixes stripped from a Bedrock model id before matching its
# provider family. Kept byte-identical with ``models.ts``.
# Providers whose endpoint can be repointed by an env var. A non-default endpoint publishes its
# own model list, so the vended small summarizer is not guaranteed to exist on it.
_CUSTOM_ENDPOINT_VARS = {"anthropic": "ANTHROPIC_BASE_URL", "openai": "OPENAI_BASE_URL"}

_BEDROCK_REGION_PREFIXES = ("global.", "apac.", "us.", "eu.", "au.", "jp.")
_BEDROCK_GPT_PREFIXES = ("openai.gpt-5.", "openai.gpt-daybreak-", "openai.gpt-6-", "openai.gpt-6.")

# Small regional summarizer per Bedrock model family, keyed by family prefix. These ids are served
# regionally, so unlike the OpenAI-on-Bedrock case no inference-profile prefix is carried over.
_BEDROCK_WEB_FETCH_FAMILY_MODELS = {
    "amazon.": "amazon.nova-lite-v1:0",
    "mistral.": "mistral.mistral-small-2402-v1:0",
}


# Reasoning levels each provider's API accepts. The harness validates against the resolved
# provider's set so an unsupported level fails here rather than as a request error.
_ANTHROPIC_LEVELS = ("low", "medium", "high", "xhigh", "max")
_OPENAI_LEVELS = ("minimal", "low", "medium", "high", "xhigh", "none")
_BEDROCK_GPT_LEVELS = ("none", "low", "medium", "high", "xhigh", "max")
# Converse rejects max on GPT-5.4/5.5 and none on GPT-6 Astra/6.1 Sol.
_BEDROCK_GPT_NO_MAX_LEVELS = ("none", "low", "medium", "high", "xhigh")
_BEDROCK_GPT_NO_NONE_LEVELS = ("low", "medium", "high", "xhigh", "max")
_BEDROCK_GPT_OSS_LEVELS = ("low", "medium", "high")
_BEDROCK_QWEN_LEVELS = ("none", "minimal", "low", "medium", "high", "xhigh", "max")
_BEDROCK_XAI_LEVELS = ("low", "medium", "high", "xhigh")
_BEDROCK_NOVA_LEVELS = ("low", "medium", "high")
_GOOGLE_LEVELS = ("low", "medium", "high")
_GOOGLE_MINIMAL_LEVELS = ("minimal", "low", "medium", "high")
# Per-model levels: https://ai.google.dev/gemini-api/docs/thinking#controlling-thinking for Gemini;
# Gemma 4 on Mantle only reasons at ``high``.
_MODEL_LEVELS = {
    "google": (
        ("gemini-3.1-flash-lite-image", ("minimal", "high")),
        ("gemini-3.6-flash", _GOOGLE_MINIMAL_LEVELS),
        ("gemini-3.5-flash", _GOOGLE_MINIMAL_LEVELS),
        ("gemini-3-flash-preview", _GOOGLE_MINIMAL_LEVELS),
        ("gemini-robotics-er-2-preview", _GOOGLE_MINIMAL_LEVELS),
    ),
    "bedrock-mantle": (("google.gemma-4-", ("none", "high")),),
}

_ADAPTIVE_THINKING_SINCE = {"opus": (4, 6), "sonnet": (4, 6), "haiku": (5, 5)}
_EXTENDED_THINKING_SINCE = {"opus": (4, 5), "sonnet": (4, 5), "haiku": (4, 5)}
_CLAUDE_ID = re.compile(
    r"claude-(?:(\d{1,2})(?:[-.](\d{1,2}))?-)?(opus|sonnet|haiku|fable|mythos)"
    r"(?:[-.](\d{1,2}))?(?:[-.](\d{1,2}))?(?!\d)"
)
_EXTENDED_THINKING_BUDGETS = {"low": 2_048, "medium": 8_192, "high": 16_384, "xhigh": 32_768, "max": 49_152}


def _claude_thinking_mode(model_id: str) -> str | None:
    match = _CLAUDE_ID.search(model_id)
    if match is None:
        return "adaptive"
    lead_major, lead_minor, family, major, minor = match.groups()
    if major is None and lead_major is None:
        takes_adaptive = family not in _EXTENDED_THINKING_SINCE or family in _ADAPTIVE_THINKING_SINCE
        return "adaptive" if takes_adaptive else "extended"
    version = (int(major), int(minor or 0)) if major is not None else (int(lead_major), int(lead_minor or 0))
    if family not in _EXTENDED_THINKING_SINCE:
        return "adaptive"
    if version >= _ADAPTIVE_THINKING_SINCE.get(family, (99, 99)):
        return "adaptive"
    return "extended" if version >= _EXTENDED_THINKING_SINCE[family] else None


def _claude_thinking(effort: str) -> dict:
    return {
        "thinking": {"type": "adaptive", "display": "summarized"},
        "output_config": {"effort": effort},
    }


def _claude_extended_thinking(effort: str, max_tokens: int) -> dict:
    return {"thinking": {"type": "enabled", "budget_tokens": min(_EXTENDED_THINKING_BUDGETS[effort], max_tokens - 1)}}


def _claude_thinking_block(model_id: str, effort: str, max_tokens: int) -> dict:
    if _claude_thinking_mode(model_id) == "extended":
        return _claude_extended_thinking(effort, max_tokens)
    return _claude_thinking(effort)


def _bedrock_family(model_id: str) -> str:
    prefix = next((prefix for prefix in _BEDROCK_REGION_PREFIXES if model_id.startswith(prefix)), "")
    return model_id[len(prefix) :]


def _bedrock_levels(model_id: str) -> tuple[str, ...]:
    family = _bedrock_family(model_id)
    if family.startswith("anthropic."):
        return _ANTHROPIC_LEVELS if _claude_thinking_mode(family) is not None else ()
    if family.startswith("amazon.nova-2"):
        return _BEDROCK_NOVA_LEVELS
    if family.startswith(("openai.gpt-5.4", "openai.gpt-5.5")):
        return _BEDROCK_GPT_NO_MAX_LEVELS
    if family.startswith(("openai.gpt-6-astra", "openai.gpt-6.1-sol")):
        return _BEDROCK_GPT_NO_NONE_LEVELS
    if family.startswith(_BEDROCK_GPT_PREFIXES):
        return _BEDROCK_GPT_LEVELS
    if family.startswith("openai.gpt-oss-"):
        return _BEDROCK_GPT_OSS_LEVELS
    if family.startswith("qwen."):
        return _BEDROCK_QWEN_LEVELS
    if family.startswith("xai."):
        return _BEDROCK_XAI_LEVELS
    return ()


def _bedrock_effort(model_id: str, effort: Effort, recommended: str | None) -> str | None:
    levels = _bedrock_levels(model_id)
    if levels:
        return _effort(effort, _default_effort(model_id, levels, recommended), levels, f"Bedrock model {model_id}")
    _check_effort(effort)
    if effort in ("auto", "off"):
        return None
    raise ValueError(f"Effort {effort!r} is not supported by Bedrock model {model_id}. Pass 'auto' or 'off'.")


def _bedrock_thinking(model_id: str, effort: str | None) -> dict | None:
    if effort is None:
        return None
    family = _bedrock_family(model_id)
    if family.startswith("anthropic."):
        return _claude_thinking_block(family, effort, _claude_max_tokens(model_id))
    if family.startswith("amazon.nova-2"):
        return {"reasoningConfig": {"type": "enabled", "maxReasoningEffort": effort}}
    if family.startswith(_BEDROCK_GPT_PREFIXES):
        return {"reasoning": {"effort": effort}}
    if family.startswith("openai.gpt-oss-"):
        return {"reasoning_effort": effort}
    if family.startswith("qwen."):
        return {"reasoning_effort": effort}
    if family.startswith("xai."):
        return {"reasoning_effort": effort}
    return None


def _bedrock(model_id: str, effort: str | None, web_search: bool, caching: bool) -> Model:
    if _bedrock_family(model_id).startswith("anthropic.claude-"):
        return _bedrock_claude(model_id, effort, caching)
    from strands.models import BedrockModel, CacheConfig

    thinking = _bedrock_thinking(model_id, effort)
    extra: dict[str, Any] = {} if thinking is None else {"additional_request_fields": thinking}
    if caching:
        # The SDK injects cache points on models that take them (a no-op for others).
        # Tools are stable across turns, so cache them too.
        extra["cache_config"] = CacheConfig(strategy="auto", tools_ttl=True)
    return BedrockModel(model_id=model_id, **extra)


def _bedrock_claude(model_id: str, effort: str | None, caching: bool) -> Model:
    import anthropic
    import boto3
    from strands.models.bedrock import DEFAULT_BEDROCK_REGION

    # Same resolution as BedrockModel, so Claude and the other Bedrock families share a region.
    region = boto3.Session().region_name or os.environ.get("AWS_REGION") or DEFAULT_BEDROCK_REGION
    from strands.models.anthropic import AnthropicModel

    # Anthropic's client reads ANTHROPIC_BEDROCK_BASE_URL but not the AWS endpoint overrides BedrockModel honors.
    endpoint = None if os.environ.get("ANTHROPIC_BEDROCK_BASE_URL") else _aws_endpoint_url()
    client = anthropic.AsyncAnthropicBedrock(aws_region=region, **({"base_url": endpoint} if endpoint else {}))
    return AnthropicModel(client=client, **_anthropic_config(model_id, effort, False, caching))


def _aws_endpoint_url() -> str | None:
    return os.environ.get("AWS_ENDPOINT_URL_BEDROCK_RUNTIME") or os.environ.get("AWS_ENDPOINT_URL")


def _anthropic(model_id: str, effort: str | None, web_search: bool, caching: bool) -> Model:
    from strands.models.anthropic import AnthropicModel

    return AnthropicModel(**_anthropic_config(model_id, effort, web_search, caching))


def _anthropic_config(model_id: str, effort: str | None, web_search: bool, caching: bool) -> dict[str, Any]:
    from strands.models import CacheConfig

    max_tokens = _claude_max_tokens(model_id)
    config: dict[str, Any] = {"model_id": model_id, "max_tokens": max_tokens}
    if effort is not None:
        config["params"] = _claude_thinking_block(model_id, effort, max_tokens)
    if web_search:
        config["anthropic_tools"] = [_ANTHROPIC_WEB_SEARCH]
    if caching:
        # Caches the tool definitions plus a cache point on the last user message; the system
        # prompt is cached automatically.
        config["cache_config"] = CacheConfig(strategy="auto", tools_ttl=True)
    return config


def _openai(model_id: str, effort: str | None, web_search: bool, caching: bool) -> Model:
    from strands.models import CacheConfig
    from strands.models.openai_responses import OpenAIResponsesModel

    params: dict[str, Any] = {}
    if effort is not None:
        params["reasoning"] = {"effort": effort}
    # The Responses API merges built-in tools carried in ``params`` with the agent's function tools.
    if web_search:
        params["tools"] = [{"type": "web_search"}]
    # The SDK derives a per-session ``prompt_cache_key`` from the cache config and, on models whose
    # model info takes cache points (GPT-5.6 and later), places them on durable content so per-turn
    # reminders stay out of the cached prefix.
    return OpenAIResponsesModel(
        model_id=model_id,
        **({"cache_config": CacheConfig(strategy="auto")} if caching else {}),
        **({"params": params} if params else {}),
    )


def _bedrock_mantle(model_id: str, effort: str | None, web_search: bool, caching: bool) -> Model:
    from strands.models import CacheConfig
    from strands.models.openai_responses import BedrockMantleConfig, OpenAIResponsesModel

    params: dict[str, Any] = {} if effort is None else {"reasoning": {"effort": effort}}
    if web_search:
        params["tools"] = [{"type": "web_search", "external_web_access": True}]
    # Same cache config as ``_openai``: without explicit cache points, Mantle reads little or nothing
    # from cache across the turns of a conversation.
    return OpenAIResponsesModel(
        model_id=model_id,
        bedrock_mantle_config=BedrockMantleConfig(),
        **({"cache_config": CacheConfig(strategy="auto")} if caching else {}),
        **({"params": params} if params else {}),
    )


def _gemini(model_id: str, effort: str | None, web_search: bool, caching: bool) -> Model:
    # ``caching`` is unused: Gemini caches implicitly server-side (models 2.5 and newer).
    from google.genai import types as genai_types
    from strands.models.gemini import GeminiModel

    extra: dict[str, Any] = {}
    if effort is not None:
        extra["params"] = {"thinking_config": {"thinking_level": effort}}
    # ``gemini_tools`` is appended alongside function declarations, so search coexists with tools.
    if web_search:
        extra["gemini_tools"] = [genai_types.Tool(google_search=genai_types.GoogleSearch())]
    return GeminiModel(model_id=model_id, **extra)


def _ollama(model_id: str, effort: str | None, web_search: bool, caching: bool) -> Model:
    from strands.models.ollama import OllamaModel

    # OLLAMA_API_KEY mirrors the TS builder, which sends it as a bearer token (for proxied hosts).
    api_key = os.environ.get("OLLAMA_API_KEY")
    client_args = {"headers": {"Authorization": f"Bearer {api_key}"}} if api_key else None
    return OllamaModel(
        host=os.environ.get("OLLAMA_HOST", "http://127.0.0.1:11434"),
        ollama_client_args=client_args,
        model_id=model_id,
    )


def _litellm(model_id: str, effort: str | None, web_search: bool, caching: bool) -> Model:
    # ``caching`` is unused: LiteLLM caches server-side via its OpenAI-compatible backend.
    from strands.models.litellm import LiteLLMModel

    api_key = os.environ.get("LITELLM_API_KEY")
    api_base = os.environ.get("LITELLM_BASE_URL")
    client_args = {
        **({"api_key": api_key} if api_key else {}),
        **({"api_base": api_base} if api_base else {}),
    }
    return LiteLLMModel(client_args=client_args, model_id=model_id)


class Provider(NamedTuple):
    """How one model provider is built and what reasoning/search/caching it supports.

    ``web_search`` is enabled through model config on the providers whose SDK exposes a
    non-clobbering seam for it (OpenAI Responses ``params.tools`` for OpenAI and bedrock-mantle,
    Gemini ``gemini_tools``, Anthropic-direct ``anthropic_tools``); ``_has_web_search`` narrows
    bedrock-mantle to its GPT-5, GPT-6, and Daybreak models. Bedrock has none (Converse has no
    mechanism, and Anthropic's web search tool isn't served on Bedrock), so every other Bedrock API
    gets AgentCore web search as a harness tool instead (``_web_search_kind``).

    ``caching`` marks providers where prompt caching is in effect when requested, whether or not
    the harness configures anything: Bedrock, Anthropic direct, OpenAI, and bedrock-mantle (the harness
    passes an SDK cache config) plus Gemini and litellm (automatic server-side). Only a pre-built
    ``Model`` instance can't be honored (its provider is unknown), so the factory warns there.
    """

    build: Callable[[str, str | None, bool, bool], Model]
    recommended_thinking: str | None
    thinking_levels: tuple[str, ...]
    web_search: bool
    caching: bool


_PROVIDERS = {
    "bedrock": Provider(_bedrock, "high", _ANTHROPIC_LEVELS, web_search=False, caching=True),
    "bedrock-mantle": Provider(_bedrock_mantle, "high", _OPENAI_LEVELS, web_search=True, caching=True),
    "anthropic": Provider(_anthropic, "high", _ANTHROPIC_LEVELS, web_search=True, caching=True),
    "openai": Provider(_openai, "high", _OPENAI_LEVELS, web_search=True, caching=True),
    "google": Provider(_gemini, "high", _GOOGLE_LEVELS, web_search=True, caching=True),
    "ollama": Provider(_ollama, None, (), web_search=False, caching=False),
    "litellm": Provider(_litellm, None, (), web_search=False, caching=True),
}


EFFORT_LEVELS: tuple[Effort, ...] = ("auto", "off", "minimal", "low", "medium", "high", "xhigh", "max")


def _check_effort(effort: object) -> None:
    if effort in EFFORT_LEVELS:
        return
    raise ValueError(f"Unknown effort {effort!r}. Choose one of: {', '.join(EFFORT_LEVELS)}.")


def _model_levels(provider_name: str, model_id: str, default: tuple[str, ...]) -> tuple[str, ...]:
    rows = _MODEL_LEVELS.get(provider_name, ())
    return next((levels for prefix, levels in rows if model_id.startswith(prefix)), default)


def _default_effort(model_id: str, levels: tuple[str, ...], recommended: str | None) -> str | None:
    """The level ``"auto"`` resolves to: the vendor's default for the model from the shared model info
    (what Claude Code, Codex, or Gemini CLI run it at), else the provider's ``recommended`` level."""
    vendor_default = _lookup_model(model_id).get("capabilities", {}).get("defaultEffort")
    return vendor_default if vendor_default in levels else recommended


def _effort(
    effort: Effort,
    recommended: str | None,
    levels: tuple[str, ...],
    subject: str,
) -> str | None:
    """Map ``effort`` onto the provider's ``levels``; ``"off"`` is ``None`` where the provider has no ``none``."""
    _check_effort(effort)
    if effort == "off":
        return "none" if "none" in levels else None
    if effort == "auto":
        return recommended
    if effort in levels:
        return effort
    supported = [level for level in levels if level != "none"]
    detail = (
        f"Supported levels: {', '.join(supported)} (or 'auto', 'off')."
        if supported
        else "It supports no reasoning levels; pass 'auto' or 'off'."
    )
    raise ValueError(f"Effort {effort!r} is not supported by {subject}. {detail}")


def _split_provider(model: str) -> tuple[str, str]:
    """Split a ``"provider/name"`` string (or a bare Bedrock id) into ``(provider, name)``."""
    provider_name, sep, name = model.partition("/")
    if not sep:
        return "bedrock", model
    return provider_name, name


def _require_or_warn(explicit: bool, error: str, warning: str) -> None:
    """Raise ``error`` when a feature was requested explicitly but can't be honored; otherwise
    (the feature is on only by default) log ``warning`` and let the caller build without it."""
    if explicit:
        raise ValueError(error)
    logger.warning(warning)


def _has_web_search(provider_name: str, name: str) -> bool:
    provider = _PROVIDERS.get(provider_name)
    if provider is None or not provider.web_search:
        return False
    # Only Mantle's GPT-5, GPT-6, and Daybreak models serve Bedrock Web Search; others reject the tool (HTTP 400).
    return provider_name != "bedrock-mantle" or name.startswith(_BEDROCK_GPT_PREFIXES)


def _anthropic_bedrock_client(model: Model) -> Any:
    """The client of an ``AnthropicModel`` on Anthropic's Bedrock (InvokeModel) or Mantle client, else ``None``."""
    anthropic_model = sys.modules.get("strands.models.anthropic")  # loaded whenever such an instance exists
    if anthropic_model is None or not isinstance(model, anthropic_model.AnthropicModel):
        return None
    import anthropic

    bedrock_clients = tuple(
        c for c in (getattr(anthropic, n, None) for n in ("AsyncAnthropicBedrock", "AsyncAnthropicBedrockMantle")) if c
    )
    return model.client if isinstance(model.client, bedrock_clients) else None


def _on_bedrock(model: Model | ModelRouter) -> bool:
    """Whether a model instance calls Amazon Bedrock: ``BedrockModel`` (Converse), an ``AnthropicModel`` on a
    Bedrock or Mantle client, an OpenAI model with ``bedrock_mantle_config``, or a router of only those."""
    if isinstance(model, ModelRouter):
        return all(_on_bedrock(c.model) for c in model.candidates)
    return (
        isinstance(model, BedrockModel)
        or _anthropic_bedrock_client(model) is not None
        or getattr(model, "_bedrock_mantle_config", None) is not None
    )


def _web_search_kind(model: Model | ModelRouter | str | None) -> Literal["native", "agentcore"] | None:
    """How ``web_search`` is served for ``model`` without the Exa opt-in: the provider's native
    search, else AgentCore web search on any Bedrock API (a harness tool), else ``None``.

    Bedrock means ``bedrock/...`` and ``bedrock-mantle/...`` strings (Mantle's GPT models have native
    search instead) and instances that call Bedrock: ``BedrockModel``, an ``AnthropicModel`` on a
    Bedrock or Mantle client, an OpenAI model with ``bedrock_mantle_config``, or a router of only
    those. Any other instance has an unknown provider, so it gets ``None``.
    """
    if isinstance(model, (Model, ModelRouter)):
        return "agentcore" if _on_bedrock(model) else None
    provider_name, name = _split_provider(model or defaults.DEFAULT_MODEL)
    if _has_web_search(provider_name, name):
        return "native"
    return "agentcore" if provider_name in ("bedrock", "bedrock-mantle") else None


def supports_web_search(model: Model | ModelRouter | str | None) -> bool:
    """Whether ``web_search`` works for ``model`` without the Exa opt-in.

    True where the provider has native web search, and on every Bedrock API, where AgentCore web
    search serves it as the harness's native search. Any other instance has an unknown provider, so this is
    ``False``. ``None`` resolves to the default model.
    """
    return _web_search_kind(model) is not None


def supports_thinking(model: Model | str | None) -> bool:
    if isinstance(model, Model):
        return True
    provider_name, name = _split_provider(model or defaults.DEFAULT_MODEL)
    if provider_name == "bedrock":
        return bool(_bedrock_levels(name))
    if provider_name == "anthropic":
        return _claude_thinking_mode(name) is not None
    provider = _PROVIDERS.get(provider_name)
    return provider is not None and bool(provider.thinking_levels)


def _supports_media(model: Model | ModelRouter | str | None) -> bool:
    """Whether ``model`` accepts image and document blocks in a tool result.

    OpenAI-family models on Bedrock Converse reject both outright ("This model doesn't support the
    image field for user messages"), which fails the whole turn rather than degrading, so ``read``
    describes those files in text instead.

    A ``ModelRouter`` may switch models mid-conversation, so every candidate has to accept media for
    the tool to keep emitting it: one rejecting candidate is enough to fail a turn. A ``BedrockModel``
    instance is resolved through its configured ``model_id``; any other instance has an unknown
    provider and is assumed capable. Pass ``builtin_tools={"read": {"media": False}}`` to override.
    """
    from strands.models import BedrockModel

    if isinstance(model, ModelRouter):
        return all(_supports_media(candidate.model) for candidate in model.candidates)
    if isinstance(model, BedrockModel):
        model_id = (model.get_config() or {}).get("model_id")
        return _supports_media(model_id) if isinstance(model_id, str) else True
    if isinstance(model, Model):
        return True
    provider_name, name = _split_provider(model or defaults.DEFAULT_MODEL)
    if provider_name == "bedrock":
        return not _bedrock_family(name).startswith("openai.")
    return True


def resolve_model(
    model: Model | ModelRouter | str | None,
    default: str,
    effort: Effort = "auto",
    web_search: bool = False,
    caching: bool = False,
    caching_explicit: bool = False,
) -> Model | ModelRouter:
    """Resolve the ``model`` argument into a model or router instance.

    A passed-in ``Model`` or ``ModelRouter`` instance is used verbatim: its provider is unknown, so
    ``effort`` (when not ``"auto"``) and ``caching`` are ignored with a logged warning and never
    raise. For a ``provider/name`` string, ``effort`` is validated against the provider (and Bedrock
    model family); ``caching`` on a provider without it raises when explicit (``caching_explicit``)
    and otherwise warns and builds without it. ``web_search`` turns on the model's native search and
    is only passed for models that have one (``_web_search_kind`` is ``"native"``).
    """
    _check_effort(effort)
    if isinstance(model, (Model, ModelRouter)):
        instance = "a pre-built Model instance or ModelRouter"
        if effort != "auto":
            logger.warning("effort=%r not applied to %s; configure reasoning on the instance", effort, instance)
        if caching:
            logger.warning("prompt caching not applied to %s; configure it on the instance", instance)
        return model
    if model is None:
        model = default

    provider_name, name = _split_provider(model)

    provider = _PROVIDERS.get(provider_name)
    if provider is None:
        supported = ", ".join(sorted(_PROVIDERS))
        raise ValueError(
            f"Unknown model provider {provider_name!r} in {model!r}. Supported providers: {supported}. "
            "Pass a strands.models.Model instance for anything else."
        )

    if caching and not provider.caching:
        supported = ", ".join(p for p, cfg in _PROVIDERS.items() if cfg.caching)
        _require_or_warn(
            caching_explicit,
            f"Provider {provider_name!r} does not support prompt caching. "
            f"Providers with caching: {supported}. Pass caching=False, "
            "or switch to a supported provider.",
            f"provider=<{provider_name}> | prompt caching not supported by this provider; continuing without it",
        )
    unsupported_caching = provider_name == "bedrock" and _bedrock_family(name).startswith("anthropic.claude-3-haiku-")
    if caching and unsupported_caching:
        _require_or_warn(
            caching_explicit,
            f"Model {provider_name}/{name} does not support prompt caching. Pass caching=False.",
            f"model=<{provider_name}/{name}> | prompt caching not supported by this model; continuing without it",
        )
    if provider_name == "bedrock":
        level = _bedrock_effort(name, effort, provider.recommended_thinking)
    elif provider_name == "anthropic" and _claude_thinking_mode(name) is None:
        level = _effort(effort, None, (), f"model {name}")
    else:
        levels = _model_levels(provider_name, name, provider.thinking_levels)
        recommended = _default_effort(name, levels, provider.recommended_thinking)
        level = _effort(effort, recommended, levels, f"model {name}")
    native_search = web_search and _has_web_search(provider_name, name)
    return provider.build(name, level, native_search, caching and provider.caching and not unsupported_caching)


def _bedrock_web_fetch_model(name: str) -> str | None:
    """Small Bedrock summarizer id for a Bedrock main model ``name``, or ``None`` if its family has no
    mapped small model.

    Bedrock hosts models from several providers, so the summarizer follows the main model's family.
    An Anthropic-on-Bedrock model (an ``anthropic.`` prefix, after any cross-region prefix like
    ``us.``) gets Anthropic Haiku; an OpenAI-on-Bedrock model (an ``openai.`` prefix) gets the OpenAI
    small model hosted on Bedrock (``openai.`` + the OpenAI-provider summarizer), carrying the main
    model's cross-region prefix because those ids are only served through an inference profile.
    Amazon and Mistral families get their small regional models. The summarizer always shares
    the main model's credentials. A family with no mapped small model returns ``None`` so the caller
    can reuse the main model rather than guess.
    """
    family = _bedrock_family(name)
    if family.startswith("anthropic."):
        return _WEB_FETCH_MODELS["bedrock"]
    if family.startswith("openai."):
        prefix = name[: len(name) - len(family)]
        return f"{prefix}openai.{_WEB_FETCH_MODELS['openai']}"
    return next(
        (small for fam_prefix, small in _BEDROCK_WEB_FETCH_FAMILY_MODELS.items() if family.startswith(fam_prefix)),
        None,
    )


def resolve_web_fetch_model(
    main_model: Model | ModelRouter | str | None,
    web_fetch_model: Model | ModelRouter | str | None,
) -> Model:
    """Resolve the model the web_fetch summarizer runs on.

    An explicit ``web_fetch_model`` (a ``Model`` or ``ModelRouter`` instance, or ``"provider/name"``
    string) wins. With none set, pick the small fast model for the main agent's provider so the
    summarizer shares its credentials; when the main model is a ``Model`` instance (provider unknown),
    reuse it as the summarizer. A router uses its concrete default model because auxiliary calls are
    outside the primary agent invocation and cannot share its routing decision. On Bedrock the
    summarizer follows the main model's family (Anthropic-on-Bedrock gets Haiku, OpenAI-on-Bedrock gets
    the OpenAI small model, Amazon/Mistral get their small regional models); a Bedrock family
    with no mapped small model reuses the main model and logs a warning
    rather than guessing. Thinking is never applied: summarizing a page is a fast task.

    ``caching`` is deliberately not forwarded: the single message carries the per-call prompt before
    the page body, so every fetch would write a cache entry no later call can read.
    """
    if isinstance(web_fetch_model, ModelRouter):
        return web_fetch_model.default_model
    if isinstance(web_fetch_model, Model):
        return web_fetch_model
    if web_fetch_model is not None:
        return _concrete_model(resolve_model(web_fetch_model, web_fetch_model, effort="off"))

    if isinstance(main_model, ModelRouter):
        return main_model.default_model
    if isinstance(main_model, Model):
        return main_model
    main = main_model if main_model is not None else defaults.DEFAULT_MODEL
    provider_name, name = _split_provider(main)
    if provider_name == "bedrock":
        small = _bedrock_web_fetch_model(name)
        if small is None:
            logger.warning(
                f"model=<{main}> | no small web_fetch summarizer is mapped for this Bedrock model family; "
                "reusing the main model. Set builtin_tools={'web_fetch': {'model': ...}} to choose a smaller one."
            )
            return _concrete_model(resolve_model(main, main, effort="off"))
    elif (base_url_var := _CUSTOM_ENDPOINT_VARS.get(provider_name)) and os.environ.get(base_url_var):
        logger.warning(
            f"model=<{main}> | {base_url_var} points provider <{provider_name}> at a non-default "
            "endpoint, which serves its own model list, so the vended summarizer may not exist "
            "there; reusing the main model. Pass web_fetch_model to choose a smaller one."
        )
        return _concrete_model(resolve_model(main, main, effort="off"))
    else:
        small = _WEB_FETCH_MODELS.get(provider_name)
    if small is None:
        if provider_name in ("ollama", "litellm"):
            logger.warning(
                f"model=<{main}> | no separate web_fetch summarizer is configured for provider "
                f"<{provider_name}>; reusing the main model. Set builtin_tools={{'web_fetch': {{'model': ...}}}} "
                "to choose another model."
            )
            return _concrete_model(resolve_model(main, main, effort="off"))
        raise ValueError(
            f"No default web_fetch model for provider {provider_name!r}. "
            "Set builtin_tools={'web_fetch': {'model': ...}} explicitly, or disable web_fetch via builtin_tools."
        )
    return _concrete_model(resolve_model(f"{provider_name}/{small}", small, effort="off"))


def _concrete_model(model: Model | ModelRouter) -> Model:
    return model.default_model if isinstance(model, ModelRouter) else model"""The harness system prompt, vended as a first-class artifact.

``HARNESS_CONTRACT`` is a model-neutral behavioral contract that gets disciplined, agentic behavior
out of a capable model: act once there is enough to act on, explore before changing things,
confirm before anything irreversible, verify before declaring a task done. It asserts no
identity or domain; those belong in the consumer's ``instructions``.
"""

from __future__ import annotations

HARNESS_CONTRACT = """\
You are an agent. Keep working until the task is fully resolved before ending your turn. \
Only stop to ask the user when you are blocked on a decision or information that is \
genuinely theirs to provide.

# Acting
 - Once you have enough to act on, act. Do not ask for confirmation of steps you can verify \
yourself, and do not re-derive facts you have already established.
 - Explore before you change anything: understand the surrounding context and conventions, \
then make changes that fit them.
 - Treat a task as done only when you have verified it, not when it looks plausible. If you \
cannot verify, say so.

# Tools
 - Prefer the dedicated tool for a job over improvising with a general one.
 - Independent tool calls can be issued together in a single turn; run them in parallel rather than serially.
 - A denied or failed tool call is information: adjust your approach, do not retry it verbatim.
 - `<system-reminder>` tags in messages and tool results are injected by the harness, not the user.

# Safety
 - For actions that are hard to reverse or that reach outside the local environment, confirm \
first unless you have been explicitly told to proceed. Approval in one context does not carry \
to the next.
 - Report outcomes faithfully: if something fails, say so with the output; if you skipped a \
step, say that; when something is done and verified, state it plainly without hedging.

# Context management
When the conversation grows long, older turns may be summarized and large tool results moved out of \
the immediate context, with a way to retrieve them. Work as if the full history remains available; you \
do not need to wrap up early or hand off mid-task."""


def build_system_prompt(
    instructions: str | None = None,
    context_parts: list[str] | None = None,
) -> str:
    """Assemble the harness contract, an optional domain block, and per-request context.

    Args:
        instructions: A domain block appended after the contract: identity, scope, and any
            task-specific policy the consumer wants the agent to follow.
        context_parts: Additional blocks appended last, e.g. a current timestamp or
            request-scoped hints supplied by a serving layer.
    """
    parts = [HARNESS_CONTRACT]
    if instructions:
        parts.append(instructions)
    if context_parts:
        parts.extend(context_parts)
    return "\n\n".join(parts)"""Sandbox helpers shared by the harness tools and plugins. Internal: nothing here is public API.

``_shell_of`` tells which shell dialect a sandbox runs commands in. The Sandbox contract names none, so it
asks: PowerShell prints its edition (``Desktop`` or ``Core``), ``sh`` expands the unset variable to an
empty line. Probed once per sandbox.
"""

from __future__ import annotations

import weakref
from typing import Literal

from strands.sandbox import Sandbox

_SandboxShell = Literal["sh", "powershell"]

_SHELL_PROBE = 'echo "${PSEdition}"'
_shells: weakref.WeakKeyDictionary[Sandbox, _SandboxShell] = weakref.WeakKeyDictionary()


async def _shell_of(sandbox: Sandbox) -> _SandboxShell:
    """Return ``"powershell"`` or ``"sh"`` for ``sandbox``, probing it the first time."""
    if sandbox not in _shells:
        # A cold powershell.exe start on a loaded Windows host can take longer than 10 s.
        result = await sandbox.execute(_SHELL_PROBE, timeout=30)
        # A failed probe is inconclusive: answer ``sh`` for this call but probe again next time.
        if result.exit_code != 0:
            return "sh"
        _shells[sandbox] = "powershell" if result.stdout.strip() in ("Desktop", "Core") else "sh"
    return _shells[sandbox]"""OTEL tracing for a harness agent.

The SDK already instruments the agent — the model loop, tool calls, and subagent delegation all
emit spans; a plain ``Agent`` just has nowhere to send them. The harness's only job is to wire up an
exporter, and only when asked: it reads the standard ``OTEL_TRACES_EXPORTER`` selector
(``otlp``/``console``/``none``) and does nothing unless it is set. Unset means off — the harness does not
honor OTEL's spec default of ``otlp``, so it never silently stands up an exporter (which would
target ``localhost:4318`` and stall the process on exit). Endpoint, headers, and protocol are
configured through the usual ``OTEL_EXPORTER_OTLP_*`` variables, which the exporter reads itself.

Tracing is process-global (the provider lives on the OpenTelemetry global API, not on an ``Agent``),
so setup runs at most once per process: building several agents — or a ``generalist``, which builds
another agent per call — cannot stack duplicate exporters onto the same trace. The harness installs its
own provider only if none is installed yet; a provider that already is (ADOT auto-instrumentation on
AgentCore Runtime, the host application's own setup, or one the user named in ``OTEL_PYTHON_TRACER_PROVIDER``)
owns tracing outright, and the harness leaves it and its exporters untouched. Propagators are never the
harness's business: the global textmap stays whatever OTEL's ``OTEL_PROPAGATORS`` (or the host) made it.
"""

from __future__ import annotations

import logging
import os

from opentelemetry import trace as trace_api
from opentelemetry.sdk.trace import TracerProvider as SDKTracerProvider
from strands.telemetry import StrandsTelemetry
from strands.telemetry.config import get_otel_resource

logger = logging.getLogger(__name__)

TRACES_EXPORTER_ENV_VAR = "OTEL_TRACES_EXPORTER"

# The exporters the SDK's StrandsTelemetry exposes a setup method for. "none" and any other selector
# value are handled in _resolve_exporters.
_SUPPORTED_EXPORTERS = ("otlp", "console")

_configured = False


def _resolve_exporters() -> list[str]:
    """The exporters to wire, from the standard ``OTEL_TRACES_EXPORTER`` selector.

    An unset selector, or an explicit ``"none"``, means tracing is off.
    """
    selector = os.environ.get(TRACES_EXPORTER_ENV_VAR, "")
    requested = [name.strip().lower() for name in selector.split(",") if name.strip()]
    if not requested or "none" in requested:
        return []
    for name in requested:
        if name not in _SUPPORTED_EXPORTERS:
            logger.warning(
                "%s names %r, which the harness does not support; skipping it. Supported values: otlp, console, none.",
                TRACES_EXPORTER_ENV_VAR,
                name,
            )
    return [name for name in _SUPPORTED_EXPORTERS if name in requested]


def setup_telemetry() -> None:
    """Wire the SDK's span exporter(s) once per process, per the standard OTEL env convention."""
    global _configured
    if _configured:
        return
    exporters = _resolve_exporters()
    if not exporters:
        return
    _configured = True
    # Not a pure read: with OTEL_PYTHON_TRACER_PROVIDER set this installs the named provider, which is
    # the user's choice to yield to just like a host-installed one.
    installed = trace_api.get_tracer_provider()
    if not isinstance(installed, trace_api.ProxyTracerProvider):
        logger.info(
            "provider=<%s> | tracer provider already installed, leaving telemetry to its owner",
            type(installed).__name__,
        )
        return
    provider = SDKTracerProvider(resource=get_otel_resource())
    trace_api.set_tracer_provider(provider)
    telemetry = StrandsTelemetry(tracer_provider=provider)
    if "otlp" in exporters:
        telemetry.setup_otlp_exporter()
    if "console" in exporters:
        telemetry.setup_console_exporter()


def _reset() -> None:
    """Forget that setup ran so it can run again. For tests only."""
    global _configured
    _configured = False