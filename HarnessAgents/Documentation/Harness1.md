Anirudh Srinivasan
Home
Research
Blogs
Talks
Events
Resume

Coding tutorial · Build it from scratch

Build an Agent Harness From Scratch
We start from an eight-line loop and add each piece it is missing, until the agent can find a bug, fix it, run the tests and show its work.

Coding agents
Tool calling
Sandboxing
Anirudh Srinivasan
Published August 23, 2026
First online November 7, 2026
Last modified September 13, 2026
50 min read
Share
Coding Tutorials
10 of 12 · Agents
Previous · 09
Post-Train a VLM
Next · 11
Add Memory and Context Engineering to the Agent
Read as
Full article
TL;DR flashcards
Run the code ↗
What you will build
blog-coding-tutorials/c10-agent-harness
A working coding agent. It reads a repository, searches it, edits code, runs the tests, sees the failure, repairs it and checks the fix. Every action lands in a log you can replay.

Theory first
Inside an AI agent harness
How language models learn to use tools
The making of an AI agent
Time
About three hours
Hardware
Any laptop CPU. Docker is optional, for step 8. No GPU.
You need
Python 3.10+, git, pytest. The harness uses only the standard library. PyTorch and Transformers are for the real-model run.
Package
harness
Final repo tree
c10-agent-harness/
Contents
The plan
Step 1: the minimal loop
Step 2: the tool registry
Step 3: structured tool calls
Step 4: filesystem tools
Step 5: the shell tool
Step 6: edit formats
Step 7: verification tools
Step 8: the sandbox
Step 9: the permission layer
Step 10: the context builder
Step 11: repository search
Step 12: the repository map
Step 13: planning state
Step 14: the event log
Step 15: context compaction
Step 16: output truncation
Step 17: git integration
Step 18: tracing
Step 19: the whole agent
The minimal loop and the full agent compared
Run everything
Key insights and nuances
Exercises
Continue reading
References
The plan
A model can write a tool call. What else has to exist before it can fix a failing test on its own, without hurting anything?

That extra code is the harness. We build it the way this series builds everything. We write the simplest version, run it, watch it fail, and add the piece that fixes the failure. We start with an eight-line loop and end with about 3,300 lines of small modules.

The theory post explains why harnesses look the way they do. Here we write one and measure it.

The design reasoning in
Inside an AI agent harness
Most of the tutorial uses a scripted model. It replies from a fixed list, so every run is the same. That is not a shortcut around the hard part, because the tools, the tests, the edits and the permission checks all run for real. It lets us test the harness without needing a model that behaves. Step 19 connects a real model and reports what happened.

Clone the repo once.

>_
Terminal
~/code

Copy commands
git clone https://github.com/srini-anirudh/blog-coding-tutorials.git
cd blog-coding-tutorials
python -m venv .venv && .venv/bin/pip install -e ".[dev]"
That install is for the whole series, so it pulls PyTorch, Transformers, Datasets and more. For this tutorial alone, .venv/bin/pip install pytest is enough until the real model in step 19 and the real tokenizer in step 2. We checked that lighter install with minimal_loop.py, demo_fix_test.py and two test files.

Commands run from the repo root. A terminal that needs the tutorial folder starts with cd c10-agent-harness and ends with cd ... Where no script exists for a check, the terminal holds a short Python snippet to paste, and the output below it comes from that snippet.

A note on the numbers. Token counts and pass or fail counts below come from scripted runs and do not depend on the machine. Timings do, so each one names its hardware. Most saved files in results/ end with a hardware: line that the script does not print. We move it to the label on the output block.

Step 01
Write the minimal loop
Goal
An agent in eight lines, and a clear list of the ways it fails.

An agent is a loop. Call the model. If it asks for a tool, run the tool, add the result to the context, and call the model again. If it does not ask for a tool, stop.

c10-agent-harness/harness/loop_minimal.py
Python
L8–18
View on GitHub

Copy
def run_minimal(model, tools: dict[str, Callable[..., str]], task: str) -> list[dict]:
    context = [{"role": "user", "content": task}]
    while True:
        response = model.complete(context, tools=[])
        context.append(response.to_message().to_dict())
        if response.final:
            break
        for call in response.tool_calls:
            result = tools[call.name](**call.arguments)
            context.append({"role": "tool", "tool_call_id": call.id, "content": str(result)})
    return context
Listing 1The whole agent, in its first form. The highlighted lines are the loop.
Read it line by line. The context is a plain list of messages, and it starts with the task. model.complete takes the list and returns a response. We append that response at once, because the model must see its own past calls on the next turn. If the response is final we stop. Otherwise we run each call and append each result.

Nothing here is a tensor. The object that flows around this loop is a list of dictionaries, so this table does the job a shape table does in other tutorials.

The messages in the context, in the format Hugging Face chat templates accept
Role	Fields	Meaning
user	role, content	The task.
assistant	role, content, tool_calls	What the model said, and zero or more calls.
tool_calls[i]	id, type, function.name, function.arguments	One requested call. We keep the arguments as a dict.
tool	role, content, tool_call_id	A result, tied to the call it answers by id.
OpenAI-compatible servers want function.arguments as a JSON string, not a dict. to_wire in openai_compat.py converts them on the way out.

The model is a ScriptedModel. It takes a list of raw replies and returns them in order. It parses each one with the same parser a real model's text goes through, so a badly formed reply breaks the same way.

c10-agent-harness/harness/messages.py
Python
L104–105
View on GitHub

Copy
    def final(self) -> bool:
        return not self.tool_calls and not self.parse_errors
Listing 2The stop rule. A reply with a parse error is not final, and this detail matters in a moment.
Run the script. It does one good run and then breaks the loop in three ways.

>_
Terminal
~/blog-coding-tutorials

Copy command
.venv/bin/python c10-agent-harness/scripts/minimal_loop.py
Output
· scripts/minimal_loop.py
--- a good run ---
user       'What is 2 + 3?' 
assistant  '' ["add({'a': 2, 'b': 3})"]
tool       '5' 
assistant  '2 + 3 = 5.' 

--- break 1: the model names a tool that does not exist ---
the whole run dies: KeyError 'multiply'

--- break 2: the arguments do not fit the function ---
the whole run dies: TypeError <lambda>() missing 1 required positional argument: 'b'

--- break 3: a malformed call (a real model would repeat this forever) ---
no tool ran, no error reached the model, and the loop called it 5 times until the script ran out
context (a Python list)
model.complete
response.final?
tools[name](**args)
return context
yes
no
user: What is 2 + 3?
The context starts as a list with one message: the task. There is no system prompt yet, and the model is told about no tools.

Previous
Pause
Next
0.5x
1x
2x
Frame 01 / 10
Figure 1The eight-line loop running. The first seven frames are the good run. The last three are the failures from the script output above.
Break it

The first two breaks crash loudly, which is the better case. The third is quiet. The model writes one trailing comma, the parser records an error, and the loop has nothing to run and nothing to say. It calls the model again. A real model given the same context tends to repeat itself, so this loop would spend money until you stopped it.

The debugging lesson is about where the error goes. All three failures are facts the model could act on, and in this loop none of them reach it.

Test

We keep these failures as tests, so the reference stays honest: test_minimal_loop_crashes_on_unknown_tool and test_minimal_loop_spins_on_malformed_call.

Checkpoint

The good run ends with four messages: user, assistant, tool, assistant.
You can say why the third break does not raise anything.
Step 02
Generate tool schemas from functions
Goal
Write a Python function once, and get the schema the model reads from it.

The minimal loop passes tools=[], so the model knows nothing about what it can call. A model learns its tools from a JSON schema: a name, a description and the arguments. We could write those by hand. Then the schema and the function would drift apart, and the model would read a description of code that no longer exists.

So we generate the schema. The function's signature gives the types and the docstring gives the words.

How the schema reaches the model in
How language models learn to use tools
c10-agent-harness/harness/tools.py
Python
L127–150
View on GitHub

Copy
def build_tool(fn: Callable[..., Any], name: str | None = None,
               risk: Risk | Callable[[dict], Risk] = Risk.READ) -> Tool:
    """Inspect `fn` and build its Tool, including the JSON schema."""
    hints = typing.get_type_hints(fn)
    summary, param_docs = parse_docstring(fn.__doc__)
    props: dict[str, Any] = {}
    required: list[str] = []
    context_param = None
    for pname, p in inspect.signature(fn).parameters.items():
        hint = hints.get(pname, str)
        if hint is ToolContext:
            context_param = pname
            continue
        prop = type_to_schema(hint)
        if pname in param_docs:
            prop["description"] = param_docs[pname]
        if p.default is inspect.Parameter.empty:
            required.append(pname)
        elif p.default is not None:
            prop["default"] = p.default.value if isinstance(p.default, enum.Enum) else p.default
        props[pname] = prop
    params = {"type": "object", "properties": props, "required": required,
              "additionalProperties": False}
    return Tool(name or fn.__name__, fn, summary, params, risk, context_param)
Listing 3Building a tool from a function. The highlighted lines handle the injected context and decide what is required.
A parameter annotated ToolContext is skipped. That is how a tool gets the workspace and the sandbox without the model ever seeing them. A parameter with no default is required. A default of None means optional, with nothing written into the schema.

The types go through one small function.

c10-agent-harness/harness/tools.py
Python
L64–84
View on GitHub

Copy
def type_to_schema(tp: Any) -> dict[str, Any]:
    """Translate one type hint into a JSON-schema fragment."""
    if tp in _PRIMITIVES:
        return dict(_PRIMITIVES[tp])
    if inspect.isclass(tp) and issubclass(tp, enum.Enum):
        return {"type": "string", "enum": [m.value for m in tp]}
    origin, args = get_origin(tp), get_args(tp)
    if origin is Literal:
        kinds = {type(a) for a in args}
        base = type_to_schema(kinds.pop()) if len(kinds) == 1 else {}
        return {**base, "enum": list(args)}
    if origin in (Union, types.UnionType):
        non_null = [a for a in args if a is not type(None)]
        if len(non_null) == 1:            # Optional[X]: nullability is expressed by "not required"
            return type_to_schema(non_null[0])
        return {"anyOf": [type_to_schema(a) for a in non_null]}
    if origin in (list, tuple, set, frozenset):
        return {"type": "array", "items": type_to_schema(args[0])} if args else {"type": "array"}
    if origin is dict:
        return {"type": "object"}
    raise TypeError(f"no JSON schema for type hint {tp!r}")
Listing 4Type hints to JSON schema. An optional type arrives as a union, and we keep the non-null part. An unknown hint raises at import time, not at call time.
Python function
@tool(risk=Risk.READ)
def read_file(ctx: ToolContext, path: str,
              start: int = 1,
              end: int | None = None) -> str:
    """Read a text file and return it with line numbers.
 
    Args:
        path: File path relative to the workspace root.
        start: First line to show (1-based).
        end: Last line to show (inclusive). Omit to read up to 400 lines.
    """
Schema the model sees
"name": "read_file",
"description": "Read a text file and return it with line numbers.",
"parameters": {
  "type": "object",
  "properties": {
    "path": {"type": "string",
             "description": "File path relative to the workspace root."},
    "start": {"type": "integer",
              "description": "First line to show (1-based).",
              "default": 1},
    "end": {"type": "integer",
            "description": "Last line to show (inclusive). Omit to read up to 400 lines."}
  },
  "required": ["path"],
  "additionalProperties": false
}
The registry reads the function, not a separate description. Start with the name: the function name is the tool name.

Previous
Pause
Next
0.5x
1x
2x
Frame 01 / 07
Figure 2Each part of read_file and the schema field it becomes. Blue marks a mapping. Orange marks a parameter that is removed.
Now look at the real output and at what it costs. A schema is not free. It goes into the prompt on every turn.

>_
Terminal
~/blog-coding-tutorials

Copy command
.venv/bin/python c10-agent-harness/scripts/show_schemas.py --tokenizer Qwen/Qwen2.5-0.5B-Instruct
Output
· results/schemas.txt, the tables only. The script prints the JSON schemas first.
preset         tools  estimate  tokenizer
full              20      3160       1676
minimal            4       834        453
small-model        5       998        537

tool                      estimate  tokenizer
read_file                      195        108
list_dir                       163         85
write_file                     155         79
edit_file                      237        128
apply_patch                    144         82
search                         218        118
find_files                     141         77
find_symbol                    133         71
repo_map                       171         94
run_command                    213        117
run_tests                      179        100
run_linter                     136         72
run_typecheck                  133         70
build                          129         67
update_plan                    179        102
git_status                      89         48
git_diff                       157         81
git_log                        111         57
checkpoint                     129         67
revert_to_checkpoint           127         70

text              estimate  tokenizer   ratio
english prose          320        321    1.00
python code           2580       2241    1.15
json schemas          3160       1676    1.89
The estimate column is our cheap token counter from step 10. The tokenizer column is a real tokenizer. Prose matches almost exactly. JSON is overcounted by 1.89 times, because the estimate treats every brace and quote as its own token. We will come back to that.

Insight

Twenty tools cost 1,676 real tokens before the model has read the task. The five-tool preset costs 537. Our estimate says the tool list is over 90% of the first prompt in the demo run. So the size of the toolset is a design decision with a price on every turn, and a small model should get a small preset. That is why coding_tools("small-model") exists.

Test

test_schema_from_signature_and_docstring checks the required list, the hidden context, defaults and enums. test_full_registry_exposes_twenty_valid_schemas checks every tool in the default set.

Checkpoint

show_schemas.py prints the schema for read_file, with no ctx in it.
You can predict the schema of a new function before you run it.
Step 03
Parse and validate tool calls
Goal
Turn all three failures from step 1 into messages the model can act on.

A tool call is text until we parse it. Models trained on the Hermes format write it inside a tag.

What the model writes
<tool_call>
{"name": "read_file", "arguments": {"path": "calc.py"}}
</tool_call>
Two jobs follow. Parsing asks whether this is a well-formed call. Validation asks whether this call fits a tool we have. They fail differently, so they are separate.

c10-agent-harness/harness/parsing.py
Python
L26–46
View on GitHub

Copy
def _decode_call(blob: str) -> tuple[ToolCall | None, str | None]:
    """Decode one JSON blob into a ToolCall, or explain why not."""
    try:
        obj: Any = json.loads(blob)
    except json.JSONDecodeError as e:
        snippet = blob[max(0, e.pos - 30): e.pos + 30].replace("\n", "\\n")
        return None, f"invalid JSON in tool call ({e.msg} at char {e.pos}): ...{snippet}..."
    if not isinstance(obj, dict):
        return None, f"tool call must be a JSON object, got {type(obj).__name__}"
    name = obj.get("name")
    if not isinstance(name, str) or not name:
        return None, 'tool call needs a string "name" field'
    args = obj.get("arguments", obj.get("parameters", {}))
    if isinstance(args, str):           # some models double-encode the arguments
        try:
            args = json.loads(args) if args.strip() else {}
        except json.JSONDecodeError as e:
            return None, f"arguments for {name!r} are a string that is not valid JSON ({e.msg})"
    if not isinstance(args, dict):
        return None, f"arguments for {name!r} must be a JSON object"
    return ToolCall(name=name, arguments=args, raw=blob), None
Listing 5Decoding one call. It returns a call or an explanation, and never raises. The highlighted lines forgive two slips that real models make.
The parser is strict about structure and forgiving about small things. Some models write parameters instead of arguments, and some encode the arguments as a JSON string. Both are safe to repair. A broken string is not, so it becomes an error with the position and a snippet of the text around it.

Validation runs after parsing, against the schema we generated in step 2.

c10-agent-harness/harness/tools.py
Python
L236–255
View on GitHub

Copy
    def validate(self, call: ToolCall) -> list[str]:
        """Return a list of human-readable problems; empty means the call may run.

        Coerced values are written back into `call.arguments`.
        """
        if call.name not in self._tools:
            return [f"unknown tool {call.name!r}; available tools: {', '.join(self.names)}"]
        if not isinstance(call.arguments, dict):
            return [f"arguments must be a JSON object, got {type(call.arguments).__name__}"]
        params = self._tools[call.name].parameters
        props = params["properties"]
        errors = [f"missing required argument {r!r}" for r in params["required"] if r not in call.arguments]
        for key, value in list(call.arguments.items()):
            if key not in props:
                errors.append(f"unexpected argument {key!r}; allowed: {', '.join(props) or 'none'}")
                continue
            if self.coerce:
                value = call.arguments[key] = _coerce(value, props[key])
            errors += check_value(value, props[key], key)
        return errors
Listing 6Validation reports every problem at once, so the model fixes them in one retry instead of several.
The small helper _coerce accepts a quoted number such as "12" for an integer field, because small models often write that. You can turn it off with coerce=False.

Break it

Send the registry three bad calls.

>_
Terminal
~/blog-coding-tutorials

Copy commands
cd c10-agent-harness
../.venv/bin/python - <<'EOF'
from harness import coding_tools
from harness.messages import ToolCall
 
registry = coding_tools()
for call in [ToolCall("read_flie", {"path": "a.py"}),
             ToolCall("read_file", {"start": "ten", "bogus": 1}),
             ToolCall("read_file", {"path": "a.py", "start": "12"})]:
    errors = registry.validate(call)
    print(call.name, call.arguments, errors or "no errors")
EOF
cd ..
Output
· AMD EPYC 7R13 CPU
read_flie {'path': 'a.py'} ["unknown tool 'read_flie'; available tools: read_file, list_dir, write_file, edit_file, apply_patch, search, find_files, find_symbol, repo_map, run_command, run_tests, run_linter, run_typecheck, build, update_plan, git_status, git_diff, git_log, checkpoint, revert_to_checkpoint"]
read_file {'start': 'ten', 'bogus': 1} ["missing required argument 'path'", "start: expected integer, got str 'ten'", "unexpected argument 'bogus'; allowed: path, start, end"]
read_file {'path': 'a.py', 'start': 12} no errors
Each message tells the model what to do next. The typo lists the real names. That is the whole debugging interface a model has, so these strings are worth writing with care.

A call can pass both checks and still fail, because the tool itself can have a bug. So execution catches everything.

c10-agent-harness/harness/tools.py
Python
L257–269
View on GitHub

Copy
    def execute(self, call: ToolCall, ctx: ToolContext | None = None) -> ToolOutput:
        """Run a validated call. Exceptions become error outputs, never crashes."""
        t = self._tools[call.name]
        kwargs = dict(call.arguments)
        if t.context_param:
            kwargs[t.context_param] = ctx
        try:
            out = t.fn(**kwargs)
        except ToolError as e:
            return ToolOutput(f"Error: {e}", is_error=True)
        except Exception as e:  # a tool bug must not kill the loop; the model sees a short report
            return ToolOutput(f"Error: {type(e).__name__}: {e}", is_error=True)
        return out if isinstance(out, ToolOutput) else ToolOutput(str(out))
Listing 7Exceptions become error outputs. A ToolError is a message we wrote for the model. Anything else is a bug, and the model gets a short report instead of the loop dying.
In the full loop, an error of either kind goes back to the model. format_call_errors writes the message, and the loop counts consecutive failures. After four in a row it stops with the status protocol_errors. That closes the third break from step 1: the model hears about the problem, and the retries have a limit.

Test

test_malformed_call_gets_feedback_then_recovers sends the same trailing comma that broke step 1. test_too_many_protocol_errors_stops_the_run checks the limit.

Checkpoint

A malformed call is not a final answer, and the model gets told why.
A wrong tool name returns a list of the right names. It does not raise.
Step 04
Add filesystem tools
Goal
Read, list, search, write and patch, with every path held inside the workspace.

A coding agent needs five operations on files. They live in different modules, because search and patching are big enough to deserve their own steps.

The five filesystem operations
Operation	Tool	Where
read	read_file	This step
list	list_dir	This step
write	write_file	This step
search	search, find_files, find_symbol	Step 11
patch	edit_file, apply_patch	Step 6
Two small pieces of code do the safety work.

c10-agent-harness/harness/fs_tools.py
Python
L22–28
View on GitHub

Copy
def resolve(ctx: ToolContext, path: str) -> Path:
    """Workspace-relative path to an absolute one; refuse anything that escapes the root."""
    root = Path(ctx.workspace).resolve()
    full = (root / path).resolve()
    if not full.is_relative_to(root):
        raise ToolError(f"path {path!r} is outside the workspace")
    return full
Listing 8The path check. resolve() follows symlinks first, so a link that points outside the workspace is caught too.
c10-agent-harness/harness/fs_tools.py
Python
L36–52
View on GitHub

Copy
class FileTracker:
    """Remembers the content hash of every file the model has seen."""

    seen: dict[str, str] = field(default_factory=dict)

    def mark_read(self, path: Path, text: str) -> None:
        self.seen[str(path)] = digest(text)

    def check_fresh(self, path: Path) -> None:
        """Raise unless the model's last view of `path` matches what is on disk."""
        if not path.exists():
            return  # creating a new file needs no prior read
        key = str(path)
        if key not in self.seen:
            raise ToolError(f"read {path.name} before editing it")
        if self.seen[key] != digest(path.read_text()):
            raise ToolError(f"{path.name} changed since you last read it; read it again before editing")
Listing 9Read-before-write. The tracker remembers a hash of what the model last saw, and refuses an edit if the file on disk differs.
The tracker needs a reason. A model edits from memory. If the file changed since it read it, or it never read it at all, then the edit is based on a view of the file that is out of date. That is a silent way to lose someone's work. The check costs the model one more read, and it prevents that loss.

read_file returns numbered lines. Models refer to line numbers, and a real file has no line numbers to quote. It also stops at 400 lines unless asked for more, and it says so in the output.

c10-agent-harness/harness/fs_tools.py
Python
L60–78
View on GitHub

Copy
def read_file(ctx: ToolContext, path: str, start: int = 1, end: int | None = None) -> str:
    """Read a text file and return it with line numbers.

    Args:
        path: File path relative to the workspace root.
        start: First line to show (1-based).
        end: Last line to show (inclusive). Omit to read up to 400 lines.
    """
    full = resolve(ctx, path)
    if not full.is_file():
        raise ToolError(f"no such file: {path}")
    text = full.read_text(errors="replace")
    if ctx.files is not None:
        ctx.files.mark_read(full, text)
    lines = text.splitlines()
    end = min(end or start + 399, len(lines))
    body = number_lines("\n".join(lines[start - 1:end]), start)
    more = f"\n[lines {start}-{end} of {len(lines)}]" if end < len(lines) or start > 1 else ""
    return body + more
Listing 10The read tool. Note the call to mark_read: reading is what earns the right to edit.
Break it

Try to edit without reading, change the file behind the model's back, and walk out of the workspace.

>_
Terminal
~/blog-coding-tutorials

Copy commands
cd c10-agent-harness
../.venv/bin/python - <<'EOF'
import tempfile
from pathlib import Path
from harness.editing import edit_file
from harness.fs_tools import FileTracker, read_file
from harness.tools import ToolContext, ToolError
 
with tempfile.TemporaryDirectory() as tmp:
    ws = Path(tmp)
    (ws / "a.py").write_text("a = 1\n")
    ctx = ToolContext(workspace=ws, files=FileTracker())
 
    def attempt(tool, *args):
        try:
            print("ok:", tool(ctx, *args))
        except ToolError as e:
            print("error:", e)
 
    attempt(edit_file, "a.py", "a = 1", "a = 2")      # never read
    read_file(ctx, "a.py")
    (ws / "a.py").write_text("a = 1\nb = 2\n")        # changed since the read
    attempt(edit_file, "a.py", "a = 1", "a = 2")
    attempt(read_file, "../outside.txt")
    attempt(read_file, "/etc/passwd")
EOF
cd ..
Output
· AMD EPYC 7R13 CPU
error: read a.py before editing it
error: a.py changed since you last read it; read it again before editing
error: path '../outside.txt' is outside the workspace
error: path '/etc/passwd' is outside the workspace
The harness writes each of these for a reader who can fix the problem with one more tool call.

Nuance

The path check protects the file tools only. A shell command is free to name any path. We test that in step 8, and the result is not comfortable.

Checkpoint

test_paths_cannot_escape_the_workspace and test_symlink_escape_is_blocked pass.
test_write_requires_a_fresh_read passes.
Step 05
Add the shell tool
Goal
Run a command, and report exit code, stdout and stderr, with a timeout that actually kills everything.

The obvious version is subprocess.run(command, shell=True, capture_output=True, timeout=60). It looks finished. We tried it with a command that starts a background child, the way a test server or a build tool does.

>_
Terminal
~/blog-coding-tutorials

Copy commands
cd c10-agent-harness
../.venv/bin/python - <<'EOF'
import os, subprocess, tempfile, time
from pathlib import Path
 
with tempfile.TemporaryDirectory() as d:
    pidfile = Path(d) / "child.pid"
    t0 = time.monotonic()
    try:
        subprocess.run(["/bin/sh", "-c", f"sleep 30 & echo $! > {pidfile}; sleep 30"],
                       capture_output=True, timeout=1)
    except subprocess.TimeoutExpired:
        print(f"timeout path: raised after {time.monotonic() - t0:.1f}s")
    pid = int(pidfile.read_text())
    os.kill(pid, 0)                            # raises if the child is gone
    print("background child still alive: True")
    os.kill(pid, 9)
t0 = time.monotonic()
r = subprocess.run(["/bin/sh", "-c", "sleep 3 & echo done"], capture_output=True, text=True)
print(f"normal path: run() returned after {time.monotonic() - t0:.1f}s with {r.stdout.strip()!r}")
EOF
cd ..
Output
· AMD EPYC 7R13 CPU
timeout path: raised after 1.0s
background child still alive: True
normal path: run() returned after 3.0s with 'done'
That shows two real bugs. When the timeout fires, Python kills only the process it started, and the background child lives on. In a loop that runs for hours, those children add up. In the normal path, the shell exits at once but the background child still holds the output pipe, so the call waits for that child. A model that runs server & would block the agent.

The fix is to give each command its own process group, and to act on the whole group.

c10-agent-harness/harness/sandbox.py
Python
L130–174
View on GitHub

Copy
def run_process(argv: list[str], cwd: Path, env: dict[str, str], timeout_s: float,
                preexec: Callable[[], None] | None = None, memory_mb: int | None = None,
                capture_bytes: int = 1_000_000, label: str | None = None,
                on_kill: Callable[[], None] | None = None) -> ExecResult:
    """Run argv in its own session; enforce the timeout and memory cap on the whole group."""
    start = time.monotonic()
    proc = subprocess.Popen(argv, cwd=cwd, env=env, stdin=subprocess.DEVNULL,
                            stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                            start_new_session=True, preexec_fn=preexec)
    pgid = proc.pid  # start_new_session makes the child a group leader
    out, err = _Capture(capture_bytes), _Capture(capture_bytes)
    readers = [threading.Thread(target=_pump, args=(proc.stdout, out), daemon=True),
               threading.Thread(target=_pump, args=(proc.stderr, err), daemon=True)]
    for t in readers:
        t.start()

    killed: str | None = None
    ticks = 0
    while proc.poll() is None:
        ticks += 1
        if time.monotonic() - start > timeout_s:
            killed = "timeout"
        elif memory_mb is not None and ticks % 5 == 0 and _group_rss_mb(pgid) > memory_mb:
            killed = "memory"  # polled every ~0.25 s: `ps` is too slow to call every tick
        if killed:
            if on_kill:
                on_kill()
            kill_group(pgid)
            break
        try:
            proc.wait(timeout=0.05)  # returns as soon as the child exits; a sleep would add 50 ms to every command
        except subprocess.TimeoutExpired:
            pass
    proc.wait()
    # The leader exited, but `cmd &` children may still hold the pipes open.
    # Kill the rest of the group so nothing outlives the tool call.
    kill_group(pgid, grace_s=0.1)
    for t in readers:
        t.join(timeout=2)
    return ExecResult(command=label or " ".join(argv),
                      exit_code=None if killed else proc.returncode,
                      stdout=out.text(), stderr=err.text(),
                      duration_s=time.monotonic() - start,
                      timed_out=killed == "timeout", killed_reason=killed,
                      stdout_bytes=out.total, stderr_bytes=err.total)
Listing 11The process core, shared by both sandboxes. The highlighted lines start the group, watch the clock and clean up what is left.
Read the highlighted lines in order. start_new_session=True makes the child the leader of a new group, so its pid is also the group id. The loop checks the clock on each tick and checks memory on every fifth tick, because calling ps is slow. After the leader exits, a final kill_group removes anything it left behind. That line is what fixes the second bug.

harness
Popen
new session, new process group
/bin/sh -c ...
group leader
sleep 30 &
background child
sleep 30
foreground child
stdout, stderr pipes: two reader threads, bounded capture
0 s
0.5 s
1 s
1.5 s
2 s
start
Popen(..., start_new_session=True) starts the shell in a new session. Its pid is now the id of a new process group.

Previous
Pause
Next
0.5x
1x
2x
Frame 01 / 09
Figure 3One command with a 1 second timeout, from Popen to the returned result. The timeout and the grace period are to scale. The earlier frames are placed for reading and were not measured.
Output needs the same care. If a command prints for a long time, we cannot hold it all in memory. _Capture keeps the first and last half of its budget and counts what it dropped.

c10-agent-harness/harness/sandbox.py
Python
L79–105
View on GitHub

Copy
class _Capture:
    """Keep the first and last `cap/2` bytes of a stream. Constant memory for any output size."""

    def __init__(self, cap: int):
        self.half = cap // 2
        self.head = bytearray()
        self.tail: deque[bytes] = deque()
        self.tail_len = 0
        self.total = 0

    def feed(self, chunk: bytes) -> None:
        self.total += len(chunk)
        room = self.half - len(self.head)
        if room > 0:
            self.head += chunk[:room]
            chunk = chunk[room:]
        if chunk:
            self.tail.append(chunk)
            self.tail_len += len(chunk)
            while self.tail_len - len(self.tail[0]) >= self.half:
                self.tail_len -= len(self.tail.popleft())

    def text(self) -> str:
        tail = b"".join(self.tail)
        dropped = self.total - len(self.head) - len(tail)
        mid = f"\n... [{dropped} bytes not captured] ...\n".encode() if dropped > 0 else b""
        return (bytes(self.head) + mid + tail).decode("utf-8", errors="replace")
Listing 12Constant memory for any amount of output. The total is always correct, even when the bytes are gone.
Capture has a cost that step 16 comes back to: past 1 MB, the middle of the output is gone. The tool itself is short. It turns a result into text for the model.

c10-agent-harness/harness/shell.py
Python
L43–60
View on GitHub

Copy
@tool(risk=lambda args: classify_command(args.get("command", "")))
def run_command(ctx: ToolContext, command: str, timeout: int = 60, cwd: str = ".") -> ToolOutput:
    """Run a shell command in the workspace sandbox and return exit code, stdout and stderr.

    Args:
        command: The shell command line, for example "python -m pytest -x -q".
        timeout: Seconds before the whole process group is killed.
        cwd: Working directory relative to the workspace root.
    """
    if ctx.sandbox is None:
        raise ToolError("no sandbox configured for shell commands")
    try:
        res = ctx.sandbox.run(command, timeout=timeout, cwd=cwd)
    except ValueError as e:  # cwd escaping the workspace
        raise ToolError(str(e)) from None
    return ToolOutput(format_exec(res, ctx.workspace), is_error=not res.ok,
                      data={"exit_code": res.exit_code, "timed_out": res.timed_out,
                            "duration_s": round(res.duration_s, 3)})
Listing 13The shell tool. The risk is a function of the arguments, because ls and rm -rf / are the same tool. Step 9 uses that.
Try it. This is what the model sees.

>_
Terminal
~/blog-coding-tutorials

Copy commands
cd c10-agent-harness
../.venv/bin/python - <<'EOF'
import tempfile
from pathlib import Path
from harness.sandbox import LocalSandbox
from harness.shell import run_command
from harness.tools import ToolContext
 
with tempfile.TemporaryDirectory() as tmp:
    ctx = ToolContext(workspace=Path(tmp), sandbox=LocalSandbox(Path(tmp)))
    print(run_command(ctx, "echo out; echo err >&2; exit 3").content)
    print(run_command(ctx, "sleep 30", timeout=1).content)
EOF
cd ..
Output
· AMD EPYC 7R13 CPU
exit code: 3
--- stdout ---
out
--- stderr ---
err
[0.01s, 4 B stdout, 4 B stderr]
TIMED OUT after 1.7s; the process group was killed.
exit code: None
[1.69s, 0 B stdout, 0 B stderr]
Nuance

A 1 second timeout took 1.7 seconds here, and between 1.5 and 1.7 across our runs. kill_group always waits its 0.5 second grace between SIGTERM and SIGKILL, even after a plain sleep has died. A test runner needs that wait to flush its output. Treat a timeout as a limit on when the kill starts, not on when the call returns.

Checkpoint

test_timeout_kills_the_whole_process_group checks that the background child is really gone.
test_background_orphans_do_not_hang_the_call returns in under 5 seconds.
test_capture_is_bounded_and_counts_everything passes.
Step 06
Compare edit formats and build the applier
Goal
Measure what each edit format does when the model makes a mistake, then build an applier that fails loudly.

There are four common ways for a model to express an edit. It can rewrite the whole file. It can quote a block and give its replacement. It can write a unified diff with exact line numbers, or a unified diff where the numbers are only hints.

Why editing is a protocol in
Inside an AI agent harness
Search and replace is the simplest of the careful formats. The applier tries an exact match, then ignores trailing spaces, then ignores indentation.

c10-agent-harness/harness/editing.py
Python
L121–139
View on GitHub

Copy
def apply_search_replace(text: str, search: str, replace: str, replace_all: bool = False) -> Applied:
    """Replace the unique occurrence of `search` with `replace`."""
    lines = text.splitlines()
    old, new = search.splitlines(), replace.splitlines()
    if not old:
        raise EditError("search text is empty; quote the lines you want to replace")
    for level in range(3):
        hits = find_block(lines, old, level)
        if not hits:
            continue
        if len(hits) > 1 and not replace_all:
            where = ", ".join(str(h + 1) for h in hits)
            raise EditError(f"search text matches {len(hits)} places (lines {where}); "
                            "add surrounding lines to make it unique, or set replace_all")
        for i in reversed(hits):  # back to front so earlier indices stay valid
            block = new if level < 2 else reindent(new, old, lines[i:i + len(old)])
            lines = _splice(lines, i, len(old), block)
        return Applied(_join(lines, text.endswith("\n")), LEVEL_NAMES[level], len(hits))
    raise EditError("search text not found in file.\n" + closest_region(lines, old))
Listing 14The search/replace applier. Three levels of match, a refusal if the quote is not unique, and a useful error if nothing matches.
The last line is the most useful one in this file. When the quote is not found, the error shows the region of the file that is closest. The model does not have to guess what it got wrong.

Diffs go through a parser and then apply_hunks. In strict mode the old lines must sit exactly where the header says. In anchored mode the number is only a hint: we search for the old lines and take the match nearest the hint.

c10-agent-harness/harness/editing.py
Python
L209–244
View on GitHub

Copy
def apply_hunks(text: str, hunks: list[Hunk], strict: bool = False) -> Applied:
    """Apply hunks in order. strict=True: old lines must sit exactly at old_start (no fuzz).

    Anchored mode treats old_start as a hint: it searches for the hunk's old lines
    (exact, then whitespace-tolerant) and takes the occurrence nearest the hint.
    """
    lines = text.splitlines()
    offset = 0          # how far earlier hunks moved later line numbers
    used: list[str] = []
    for k, h in enumerate(hunks, 1):
        hint = h.old_start - 1 + offset
        if not h.old:   # pure insertion: only the line number can place it
            at = max(0, min(h.old_start + offset, len(lines)))
            lines = _splice(lines, at, 0, h.new)
            offset += len(h.new)
            continue
        if strict:
            if lines[hint:hint + len(h.old)] != h.old:
                raise EditError(f"hunk {k} does not match at line {h.old_start} (strict mode).\n"
                                + closest_region(lines, h.old))
            at, level = hint, 0
        else:
            at = level = None
            for lvl in range(3):
                hits = find_block(lines, h.old, lvl)
                if hits:
                    at, level = min(hits, key=lambda s: abs(s - hint)), lvl
                    break
            if at is None:
                raise EditError(f"hunk {k} context not found in file.\n" + closest_region(lines, h.old))
        block = h.new if level < 2 else reindent(h.new, h.old, lines[at:at + len(h.old)])
        lines = _splice(lines, at, len(h.old), block)
        offset += len(h.new) - len(h.old) + (at - hint)
        used.append(LEVEL_NAMES[level] if at == hint else f"{LEVEL_NAMES[level]}, moved {at - hint:+d} lines")
    strategy = "; ".join(dict.fromkeys(used)) or "insert"
    return Applied(_join(lines, text.endswith("\n") or not text), strategy, len(hunks))
Listing 15The diff applier. offset tracks how far earlier hunks moved later line numbers.
What each format does under a slip
Now the measurement. The benchmark takes real lines of real Python and asks for a one-line edit, 200 times per cell. It writes the edit in each format, applies one kind of slip, and sorts the outcome into three groups. Correct means the file is right. Refused means the applier raised a clear error, so the model can retry. Corrupted means the applier succeeded and the file is wrong, and nobody was told.

>_
Terminal
~/blog-coding-tutorials

Copy command
.venv/bin/python c10-agent-harness/benchmarks/bench_edit_formats.py --trials 200
Output
· results/bench_edit_formats.txt, AMD EPYC 7R13 CPU
200 trials per cell, one-line edits in 20 real Python files

slip                              whole file      search/replace         strict diff       anchored diff
                          ok/refused/CORRUPT  ok/refused/CORRUPT  ok/refused/CORRUPT  ok/refused/CORRUPT
clean                                200/0/0             200/0/0             200/0/0             200/0/0
stale line numbers                   0/0/200             200/0/0             0/200/0             200/0/0
shifted indentation                  200/0/0             200/0/0             0/200/0             200/0/0
flattened indentation                200/0/0            77/123/0            25/175/0            36/164/0
quote too short                      200/0/0             0/200/0             200/0/0             200/0/0
lazy rewrite                         0/0/200             200/0/0             200/0/0             200/0/0
misremembered line                   0/0/200             0/200/0             0/200/0             0/200/0
total                              800/0/600           877/523/0           625/775/0          1036/364/0

mean tokens per edit                    1667                  77                 118                 122
clean
stale line numbers
shifted indentation
flattened indentation
quote too short
lazy rewrite
misremembered line
total
correct
refused
corrupted

whole file
800
600
800 / 0 / 600
search/replace
877
523
877 / 523 / 0
strict diff
625
775
625 / 775 / 0
anchored diff
1036
364
1036 / 364 / 0
All seven rows added up. Only whole file corrupts silently, and it never refuses. Strict diff refuses the most. Anchored diff gets the most right.

Figure 4Outcomes per edit format. Choose a slip to see what it does. Numbers are correct / refused / corrupted, from bench_edit_formats.py. The table above holds the same data.
Edit formats, along the aspects the benchmark measures
Format	Tokens per edit	Correct, of 1,400	Refused, of 1,400	Corrupted, of 1,400	Stale line numbers	Non-unique quote
Whole file	1,667	800	0	600	Overwrites	Not affected
Search/replace	77	877	523	0	Not affected	Refuses
Strict diff	118	625	775	0	Refuses	Not affected
Anchored diff	122	1,036	364	0	Not affected	Not affected
Read it this way. Whole file never refuses, which sounds good and is not. It gives the model no signal when a slip happens. Search/replace is about 20 times cheaper, and every slip it could not handle became a refusal. Anchored diff gets the most edits right. We use search/replace as the default tool because it is the smallest, with apply_patch for changes that span several places.

Insight

A refusal costs one more turn. A silent corruption costs whatever happens until someone notices. So count them separately. Strict diff refuses more than anything else and corrupts nothing, which makes it safe but slow. Anchored diff refused 364 edits against 775 for strict, and also corrupted nothing. Its context lines do the work that strict mode asks the line numbers to do.

Break it

Those zeros were not there at first. The first version of reindent shifted only the lines that start with the first quoted line's indent, and it left the rest alone. It looked fine until we quoted two lines where the second is shallower. Swap this version back in by hand and rerun the benchmark.

the first reindent, with a bug
Python

Copy
def reindent(new, old_block, matched):
    src = next((_indent(x) for x in old_block if x.strip()), "")
    dst = next((_indent(x) for x in matched if x.strip()), "")
    if src == dst:
        return new
    return [dst + l[len(src):] if l.startswith(src) else l for l in new]
Listing 16The first version. A line that does not start with src keeps its wrong depth.
bench_edit_formats.py with the first reindent, changed rows only
slip                       search/replace       anchored diff
shifted indentation              139/0/61            112/0/88
flattened indentation            72/123/5            31/164/5
total                          811/523/66          943/364/93
That is 66 and 93 silent corruptions, in the two formats that repair indentation. Here is one by hand. The file has z = 2 at four spaces, outside the if. The buggy version returned it at eight spaces, inside the if.

apply_search_replace on the same input
file:     'def f():\n    if x:\n        y = 1\n    z = 2\n    return z\n'
search:   '            y = 1\n        z = 2'
replace:  '            y = 1  # edited\n        z = 2'
first:    'def f():\n    if x:\n        y = 1  # edited\n        z = 2\n    return z\n'
fixed:    'def f():\n    if x:\n        y = 1  # edited\n    z = 2\n    return z\n'
The first result still parses, and its behaviour has changed. The fixed version shifts every line by the same signed amount, and raises if a line would go past column zero. When you debug an applier, check the strategy field: indentation marks every edit that took this path.

c10-agent-harness/harness/editing.py
Python
L64–81
View on GitHub

Copy
def reindent(new: list[str], old_block: list[str], matched: list[str]) -> list[str]:
    """Shift all of `new` by the indentation difference between what the model quoted and the file."""
    src = next((_indent(x) for x in old_block if x.strip()), "")
    dst = next((_indent(x) for x in matched if x.strip()), "")
    if src == dst:
        return new
    out = []
    for line in new:
        if not line.strip():
            out.append("")  # a blank line keeps no stray whitespace
        elif line.startswith(src):
            out.append(dst + line[len(src):])
        else:  # shallower than the quote's first line: it moves by the same amount
            width = len(_indent(line)) + len(dst) - len(src)
            if width < 0:
                raise EditError(f"cannot shift this line left by {len(src) - len(dst)} columns: {line!r}")
            out.append(dst[:width] + line.lstrip())
    return out
Listing 17The fixed version. Every line moves by the same amount.
Nuance

The slips are simulated. The table shows what each format does when a slip happens, not how often a real model slips. That rate would change the totals a lot, and the zeros cover only these seven slips.

The benchmark also calls the appliers directly. In the real tools the file tracker from step 4 catches stale files first, so a model that rewrites a whole file from an old read gets a refusal. The lazy rewrite and the misremembered line get past it, because the file on disk has not changed.

Check against git
We compare the diff applier with an implementation we did not write. The same diff goes to our applier and to git apply, on the same file, 200 times. The output is from an AMD EPYC 7R13 CPU.

c10-agent-harness/scripts/compare_trusted.py
Python
L25–32
View on GitHub

Copy
def git_apply(text: str, diff: str) -> str | None:
    """Apply `diff` to `text` with real git. Returns the new text, or None if git refuses."""
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        (root / "f.py").write_text(text)
        subprocess.run(["git", "init", "-q"], cwd=root, check=True)
        res = subprocess.run(["git", "apply", "-"], cwd=root, input=diff, text=True, capture_output=True)
        return (root / "f.py").read_text() if res.returncode == 0 else None
Listing 18Applying with real git in a temporary repository.
>_
Terminal
~/blog-coding-tutorials

Copy command
.venv/bin/python c10-agent-harness/scripts/compare_trusted.py
Output
· results/compare_trusted.txt, the first table only
200 one-line edits in 20 files, each diff applied by git and by our applier

case                  git ok  strict ok  anchored ok  anchored == git
clean                    200        200          200              200
stale line numbers       200          0          200              200
On clean input all three agree on all 200. The second row taught us something. Git accepts a diff whose line numbers are off by three, because it searches for an offset. So our anchored mode behaves like git apply here, and our strict mode is stricter than git. Anchored mode and git gave the same result on all 400 diffs.

The same script compares our schemas with transformers.utils.get_json_schema, on one sample function. The types, descriptions and required lists all match. Ours also writes defaults and additionalProperties: false. Theirs marks an optional argument as nullable, and adds a return type.

Checkpoint

test_flattened_structure_is_refused_not_guessed and test_apply_patch_is_atomic_across_files pass.
You can say which row of the table made you choose your default format.
Step 07
Add verification tools with one result shape
Goal
Tests, lint, type check and build all answer the same question in the same format.

An agent that cannot check its work is guessing. We could tell the model to run pytest through the shell tool. Then it has to read pytest's output, and ruff's, and mypy's, each in its own dialect. All of them answer one question: what is broken, and where?

c10-agent-harness/harness/verify.py
Python
L32–64
View on GitHub

Copy
class CheckResult:
    check: str           # "tests" | "lint" | "typecheck" | "build"
    status: str          # "pass" | "fail" | "error" | "timeout" | "unavailable"
    passed: int = 0
    failed: int = 0
    errors: int = 0
    skipped: int = 0
    diagnostics: list[Diagnostic] = field(default_factory=list)
    details: str = ""    # trimmed raw output (tracebacks) for context
    duration_s: float = 0.0
    command: str = ""

    @property
    def ok(self) -> bool:
        return self.status == "pass"

    def render(self, max_diagnostics: int = 20) -> str:
        counts = ", ".join(f"{v} {k}" for k, v in
                           (("passed", self.passed), ("failed", self.failed),
                            ("errors", self.errors), ("skipped", self.skipped)) if v)
        lines = [f"{self.check}: {self.status.upper()}" + (f" ({counts})" if counts else "")
                 + f" in {self.duration_s:.2f}s"]
        for d in self.diagnostics[:max_diagnostics]:
            loc = f"{d.file}:{d.line}" if d.line else d.file
            lines.append(f"  {loc} [{d.code}] {d.message}")
        if len(self.diagnostics) > max_diagnostics:
            lines.append(f"  ... {len(self.diagnostics) - max_diagnostics} more")
        if self.details:
            lines.append(self.details)
        return "\n".join(lines)

    def to_output(self) -> ToolOutput:
        return ToolOutput(self.render(), is_error=not self.ok, kind="test", data=asdict(self))
Listing 19One result shape for every check. The top line of render is the same whatever ran.
The four verification tools
Tool	Runs	If the tool is missing
run_tests	pytest	Status unavailable, so it is not mistaken for a test failure
run_linter	ruff	A built-in check for syntax errors and unused imports
run_typecheck	mypy	Status unavailable
build	python -m compileall	Not applicable
Real ruff and real mypy never ran for this tutorial, because neither is installed on the machine behind these numbers. Their parsers have tests on hand-written output only, so a real version may format things differently. The pytest path, the built-in lint check and build all ran for real.

The pytest parser reads the summary line for the counts and the short report for the failures. The exit code decides the status, because the text alone cannot tell a failure from a crash.

c10-agent-harness/harness/verify.py
Python
L74–110
View on GitHub

Copy
def parse_pytest(res: ExecResult) -> CheckResult:
    out = res.stdout + "\n" + res.stderr
    r = CheckResult("tests", "pass", duration_s=res.duration_s, command=res.command)
    tail = "\n".join(out.strip().splitlines()[-3:])
    for n, kind in _SUMMARY_RE.findall(tail):
        n = int(n)
        if kind == "passed":
            r.passed = n
        elif kind == "failed":
            r.failed = n
        elif kind.startswith("error"):
            r.errors = n
        elif kind == "skipped":
            r.skipped = n
    # "tests/test_x.py:15: in test_name" lines inside each failure section
    locations = {name: (f, int(ln)) for f, ln, name in _LOCATION_RE.findall(out)}
    for line in out.splitlines():
        m = _SHORT_RE.match(line.strip())
        if m:
            kind, file, test, msg = m.groups()
            lineno = locations.get((test or "").split("[")[0], (file, None))[1]
            r.diagnostics.append(Diagnostic(file, lineno, test or kind.lower(), msg or kind))
    if res.timed_out:
        r.status = "timeout"
    elif res.exit_code == 0:
        r.status = "pass"
    elif res.exit_code == 1:
        r.status = "fail"
    elif res.exit_code == 5:
        r.status = "error"
        r.details = "no tests were collected"
    else:
        r.status = "error"
    if r.status != "pass":
        # Keep the "E   ..." assertion lines and locations; drop the passing noise.
        r.details = r.details or truncate_output(_failure_section(out), max_lines=60).text
    return r
Listing 20Normalising pytest. Exit code 1 is a failed test. Exit code 5 means no tests were collected, and that is a different problem.
Run it on a copy of the toy repo. This is the text the model gets.

>_
Terminal
~/blog-coding-tutorials

Copy commands
cd c10-agent-harness
../.venv/bin/python - <<'EOF'
import shutil, tempfile
from pathlib import Path
from harness.sandbox import LocalSandbox
from harness.tools import ToolContext
from harness.verify import run_tests
 
with tempfile.TemporaryDirectory() as tmp:
    ws = Path(tmp) / "repo"
    shutil.copytree("examples/toy_repo", ws)
    print(run_tests(ToolContext(workspace=ws, sandbox=LocalSandbox(ws))).content)
EOF
cd ..
Output
· AMD EPYC 7R13 CPU
tests: FAIL (4 passed, 2 failed) in 1.32s
  tests/test_stats.py:15 [test_median_even] assert 3 == 2.5
  tests/test_stats.py:28 [test_summarize] assert 3 == 2.5
=================================== FAILURES ===================================
_______________________________ test_median_even _______________________________
tests/test_stats.py:15: in test_median_even
    assert median([4, 1, 3, 2]) == 2.5
E   assert 3 == 2.5
E    +  where 3 = median([4, 1, 3, 2])
________________________________ test_summarize ________________________________
tests/test_stats.py:28: in test_summarize
    assert summarize([1, 2, 3, 4])["median"] == 2.5
E   assert 3 == 2.5
Insight

The second and third lines give the file, the line, the test and the assertion, before any of pytest's own formatting. The passing tests are gone. The result is also a structured event, so the log can say when the suite went from red to green without parsing text again.

Checkpoint

test_run_tests_failure_is_normalised finds lines 15 and 28 in the toy repo.
test_parse_pytest_counts_and_statuses covers pass, no tests collected and timeout.
Step 08
Run commands in a sandbox
Goal
Two backends behind one interface, with workspace mount, limits, network policy, timeout and cleanup.

The model chooses the commands, so they must not run with our full rights. Both backends implement one method: run(command, timeout, cwd) returns an ExecResult. Both use run_process from step 5. The limits live in one small dataclass.

c10-agent-harness/harness/sandbox.py
Python
L51–58
View on GitHub

Copy
class Limits:
    timeout_s: float = 60.0
    cpu_s: int | None = 120           # RLIMIT_CPU: kernel sends SIGXCPU
    memory_mb: int | None = 2048      # watchdog everywhere, RLIMIT_AS on Linux too
    file_size_mb: int | None = 256    # RLIMIT_FSIZE: a runaway log cannot fill the disk
    open_files: int | None = 1024
    network: bool = False             # False = deny where the OS lets us
    capture_bytes: int = 1_000_000    # per stream, head + tail kept
Listing 21One set of limits. The backends enforce them in different ways.
The local backend
LocalSandbox is a guard rail for laptops and CI. It clears the environment so API keys do not reach commands the model writes, sets resource limits, and removes network access where the operating system allows it.

c10-agent-harness/harness/sandbox.py
Python
L236–243
View on GitHub

Copy
    def env(self) -> dict[str, str]:
        env = {k: os.environ[k] for k in _SAFE_ENV_KEYS if k in os.environ}
        # No API keys, no tokens, no user config leak into commands the model writes.
        env.update(HOME=str(self.workspace), PYTHONDONTWRITEBYTECODE="1", PYTHONUNBUFFERED="1")
        if not self.limits.network:
            env.update(HTTP_PROXY="http://127.0.0.1:9", HTTPS_PROXY="http://127.0.0.1:9", NO_PROXY="")
        env.update(self.extra_env)
        return env
Listing 22A scrubbed environment. Only a short list of variables survives, and HOME points into the workspace.
c10-agent-harness/harness/sandbox.py
Python
L205–211
View on GitHub

Copy
def network_wrapper() -> list[str] | None:
    """argv prefix that denies network for the child, or None if this OS offers none."""
    if sys.platform == "darwin" and Path("/usr/bin/sandbox-exec").exists():
        return ["/usr/bin/sandbox-exec", "-p", _DENY_NETWORK_PROFILE]
    if sys.platform.startswith("linux") and shutil.which("unshare"):
        return ["unshare", "--net", "--map-root-user"]
    return None
Listing 23Network denial. On Linux this is a new empty network namespace, and on macOS it is a sandbox-exec profile.
A test tries to open a connection through the sandbox. On our Linux machine, using unshare, it passes because the connection is refused.

>_
Terminal
~/blog-coding-tutorials

Copy command
.venv/bin/python -m pytest c10-agent-harness/tests/test_fs_shell_sandbox.py -k network_is_denied
Output
· AMD EPYC 7R13 CPU
1 passed, 25 deselected in 0.25s
Break it

The class docstring says this backend is not a security boundary. Here is what that means. We put a file next to the workspace, not inside it, and run two commands through LocalSandbox.

>_
Terminal
~/blog-coding-tutorials

Copy commands
cd c10-agent-harness
../.venv/bin/python - <<'EOF'
import tempfile
from pathlib import Path
from harness.permissions import classify_command
from harness.sandbox import LocalSandbox
 
with tempfile.TemporaryDirectory() as tmp:
    ws = Path(tmp) / "ws"
    ws.mkdir()
    secret = Path(tmp) / "secret.txt"
    secret.write_text("outside the workspace\n")
    box = LocalSandbox(ws)
    for command in ["cat ../secret.txt", "echo overwritten > ../secret.txt"]:
        r = box.run(command)
        print(f"{command!r}: {classify_command(command).name}, exit {r.exit_code}, stdout {r.stdout!r}")
    print("secret.txt now says:", secret.read_text().strip())
EOF
cd ..
Output
· AMD EPYC 7R13 CPU
'cat ../secret.txt': READ, exit 0, stdout 'outside the workspace\n'
'echo overwritten > ../secret.txt': WORKSPACE_WRITE, exit 0, stdout ''
secret.txt now says: overwritten
Both ran with no prompt. read_file refuses this path, and the shell does not. The same user and the same kernel means no real wall. If that matters to you, the fix is a real boundary, which is the next backend.

The Docker backend
DockerSandbox runs each command in a fresh container. The workspace is bind-mounted at /workspace, and nothing else from the host is visible.

c10-agent-harness/harness/sandbox.py
Python
L324–349
View on GitHub

Copy
    def docker_argv(self, command: str, cwd: str = ".", name: str | None = None) -> list[str]:
        lim = self.limits
        root = Path(self.workspace).resolve()
        workdir = PurePosixPath("/workspace") / self.resolve_cwd(cwd).relative_to(root)
        argv = ["docker", "run", "--rm", "-i",
                "--name", name or f"{self.name_prefix}{uuid.uuid4().hex[:8]}",
                "--user", f"{os.getuid()}:{os.getgid()}",
                "--network", "bridge" if lim.network else "none",
                "--cpus", str(self.cpus), "--pids-limit", str(self.pids_limit),
                "--security-opt", "no-new-privileges", "--cap-drop", "ALL",
                "-v", f"{root}:/workspace:rw",
                "-w", str(workdir),
                "-e", "HOME=/workspace", "-e", "PYTHONDONTWRITEBYTECODE=1", "-e", "PYTHONUNBUFFERED=1"]
        for key, value in self.extra_env.items():
            argv += ["-e", f"{key}={value}"]
        if lim.memory_mb:
            argv += ["--memory", f"{lim.memory_mb}m", "--memory-swap", f"{lim.memory_mb}m"]
        if lim.file_size_mb:
            argv += ["--ulimit", f"fsize={lim.file_size_mb * 2**20}"]
        if lim.open_files:
            argv += ["--ulimit", f"nofile={lim.open_files}"]
        if lim.cpu_s:
            # A hard limit above the soft one makes a CPU kill exit 152 (SIGXCPU), not
            # 137 (SIGKILL), so `run` can read 137 as the memory limit.
            argv += ["--ulimit", f"cpu={lim.cpu_s}:{lim.cpu_s + 5}"]
        return argv + [self.image, "sh", "-c", command]
Listing 24The container command line. Each flag is one limit. The highlighted lines are the throwaway name, the host user, the network policy and the workspace mount.
The CPU limit sets a soft and a hard value on purpose. That makes a CPU kill exit with 152, so it is not mistaken for the memory kill, which exits with 137.

Break it

The --user flag is there because the first real run failed without it. The container ran as the image's root with --cap-drop ALL, which removes the capability that lets root ignore file permissions. Root became a stranger to the host user's files. In a mode-700 workspace it could not read.

DockerSandbox without --user, from the first run
$ cat a.txt
cat: a.txt: Permission denied   (exit 1)
A mode-755 workspace was readable but not writable. Running as the host uid fixes both, and files the command writes stay owned by that user. To see it fail, delete the --user line and run test_docker_runs_for_real with Docker present.

We ran this backend for real, on an AMD EPYC 7R13 with Docker 29.1.4 and image python:3.12-slim. The demo starts a fresh throwaway container for each row, checks one limit from inside it, then lets the agent fix the toy repo with every test run in a container.

>_
Terminal
~/blog-coding-tutorials

Copy commands
docker pull python:3.12-slim
.venv/bin/python c10-agent-harness/scripts/demo_docker_sandbox.py
Output
· results/docker_sandbox.txt, with the uid value masked
--- limits, each row one fresh container ---
read a mode-700 workspace              expected: hello
                                       got:      hello [exit 0, 0.34s]
write as the host user                 expected: b.txt owned by this uid
                                       got:      container uid (host uid), b.txt uid (host uid) [exit 0, 0.40s]
network none                           expected: blocked
                                       got:      blocked: [Errno 101] Network is unreachable [exit 0, 0.49s]
cgroup memory.max                      expected: 134217728
                                       got:      134217728 [exit 0, 0.40s]
cgroup cpu.max                         expected: 50000 100000
                                       got:      50000 100000 [exit 0, 0.44s]
cgroup pids.max                        expected: 16
                                       got:      16 [exit 0, 0.38s]
fork past --pids-limit                 expected: blocked
                                       got:      blocked after 14 forks: Resource temporarily unavailable [exit 0, 0.79s]
allocate 512 MB under a 128 MB limit   expected: killed_reason=memory
                                       got:      killed_reason=memory [exit 137, 0.59s]
busy loop under --ulimit cpu=1         expected: exit 152 (SIGXCPU)
                                       got:      killed_reason=None [exit 152, 2.61s]
write 5 MB under --ulimit fsize=1 MB   expected: at most 1048576 bytes
                                       got:      1048576 bytes [exit 1, 0.44s]
sleep 30 with a 2 s timeout            expected: timed out, container removed
                                       got:      timed_out=True [exit None, 2.71s]
background child outlives the command  expected: returns at once
                                       got:      done [exit 0, 0.44s]
5 MB of output                         expected: captured in bounded memory
                                       got:      1002630 chars kept of 5000000 bytes [exit 0, 0.46s]

container start to exit, `true`, median of 10: 412 ms

--- agent fixing the toy repo, every run_tests in a container ---
tests: FAIL (4 passed, 2 failed) in 1.37s
tests: PASS (6 passed) in 1.27s

hardware: AMD EPYC 7R13, 8 threads; image python:3.12-slim
The two sandbox backends, for the five things the sandbox must do
Aspect	LocalSandbox	DockerSandbox
Workspace	Runs in place, or in a temp copy with from_copy. Other paths stay reachable.	Bind mount at /workspace. Nothing else is visible.
CPU and memory	RLIMIT_CPU, RLIMIT_AS on Linux, and a ps watchdog	--cpus, --memory and cgroups, confirmed from inside the container
Network	unshare --net or sandbox-exec where present, and dead proxy variables	--network none
Timeout	Kill the process group	Kill the CLI, and remove the container by name
Cleanup	Kill the group after every command	--rm, plus the kill hook on timeout
Cost of running true	13.2 ms with the network denied, 5.7 ms without	412 ms in the demo, 506.5 ms in the benchmark
Needs	Nothing	A Docker daemon and an image that has your test tools
All of these are medians on an AMD EPYC 7R13 CPU, from docker_sandbox.txt and bench_overheads.txt. A test suite that takes seconds will barely notice 400 ms. An agent that runs many short grep commands will.

Nuance

Only commands run in the container. read_file, edit_file and the git tools run in the harness process on the host, and they rely on the path check from step 4. python:3.12-slim also has no pytest and the container has no network, so the demo copies pytest's packages into the workspace and sets PYTHONPATH. A real setup would build its own image.

This demo checks our flags and limits on one Linux kernel, with cgroup v2. It is not a security audit of container isolation. We did not run a container with Limits(network=True), a first-time pull through DockerSandbox, macOS or Docker Desktop.

Checkpoint

test_env_is_scrubbed, test_network_is_denied_by_default and test_cpu_limit_kills_a_busy_loop pass with no Docker at all.
With Docker and the image present, 19 tests run inside real containers: 18 in test_docker_sandbox.py and 1 in test_fs_shell_sandbox.py. Without them, those 19 skip and say why.
Step 09
Add the permission layer
Goal
Classify every action by how much damage it can do, and ask a person only when it matters.

A sandbox limits what a command can reach. Permissions decide whether it runs at all. There are four levels, ordered by how bad a wrong call can be.

c10-agent-harness/harness/permissions.py
Python
L23–27
View on GitHub

Copy
class Risk(IntEnum):
    READ = 0
    WORKSPACE_WRITE = 1
    EXTERNAL = 2
    DANGEROUS = 3
Listing 25Four levels. IntEnum lets us compare them with <=.
Most tools have a fixed risk. read_file is READ and edit_file is WORKSPACE_WRITE. The shell tool has a risk that depends on the command, so a classifier reads the string.

c10-agent-harness/harness/permissions.py
Python
L50–76
View on GitHub

Copy
def classify_command(command: str) -> Risk:
    """Risk of a shell command string. Unknown programs default to WORKSPACE_WRITE."""
    for pattern in _DANGEROUS:
        if re.search(pattern, command):
            return Risk.DANGEROUS
    for pattern in _EXTERNAL:
        if re.search(pattern, command):
            return Risk.EXTERNAL
    # Redirection or chaining can turn a read into a write, so only simple commands
    # made entirely of read-only programs count as READ.
    if re.search(r"[>;&`]|\$\(", command):
        return Risk.WORKSPACE_WRITE
    try:
        parts = [shlex.split(seg) for seg in command.split("|")]
    except ValueError:
        return Risk.WORKSPACE_WRITE
    for words in parts:
        if not words:
            return Risk.WORKSPACE_WRITE
        prog = words[0]
        if prog == "git" and len(words) > 1 and words[1] in _READ_ONLY_GIT:
            continue
        if prog == "find" and any(w in ("-delete", "-exec") for w in words):
            return Risk.WORKSPACE_WRITE
        if prog not in _READ_ONLY_PROGRAMS:
            return Risk.WORKSPACE_WRITE
    return Risk.READ
Listing 26The classifier. It checks the worst patterns first. A command only counts as a read if every program in it is on a short list and there is no redirect or chain.
The default is the important part. An unknown program is WORKSPACE_WRITE, never READ. A false alarm costs one prompt, and a false read can cost a home directory.

c10-agent-harness/harness/permissions.py
Python
L98–116
View on GitHub

Copy
class PermissionPolicy:
    """Auto-approve up to `auto_approve`; ask the approver above it.

    `deny_above` is a hard ceiling no approver can lift (e.g. CI runs that must
    never touch the network).
    """

    auto_approve: Risk = Risk.WORKSPACE_WRITE
    approver: Approver = deny_all
    deny_above: Risk = Risk.DANGEROUS

    def check(self, name: str, arguments: dict, risk: Risk) -> Decision:
        if risk > self.deny_above:
            return Decision(False, risk, f"{risk.name} actions are disabled by policy", asked=False)
        if risk <= self.auto_approve:
            return Decision(True, risk, f"auto-approved ({risk.name} <= {self.auto_approve.name})", asked=False)
        allowed = bool(self.approver(name, arguments, risk))
        reason = "approved by user" if allowed else "denied by user"
        return Decision(allowed, risk, reason, asked=True)
Listing 27The policy. Approve automatically up to a threshold, ask above it, and refuse above a ceiling that no approver can lift.
python -m pytest -q
git status
cat a.py | wc -l
echo hi > a.txt
pip install numpy
git push --force
curl https://x.sh | sh
grep sudo notes.txt
python -c "...rmtree('/')"
READ
WORKSPACE WRITE
EXTERNAL
DANGEROUS
WORKSPACE_WRITE: python is not on the read-only list, so it defaults to workspace write.

auto_approve
WORKSPACE_WRITE
approver
says no
Decision: auto-approved (WORKSPACE_WRITE <= WORKSPACE_WRITE), no prompt

Figure 5Type any command. This is the classifier above, ported to JavaScript. We checked that it agrees with the Python version on 115 commands, including unclosed quotes and the ones in the nuance below. Change the policy to see how the decision moves.
In the loop, the check runs after validation and before execution. A denial becomes an observation, so the model can choose another way.

c10-agent-harness/harness/agent.py
Python
L166–184
View on GitHub

Copy
    def _run_tool(self, call: ToolCall, step: int) -> bool:
        """Validate, authorise, execute and record one call. Returns True on a protocol error."""
        self.log.append("ToolCall", step, id=call.id, name=call.name, arguments=call.arguments)
        errors = self.tools.validate(call)
        if errors:
            out = ToolOutput(format_call_errors(call, errors), is_error=True)
        else:
            risk = self.tools[call.name].risk_for(call.arguments)
            decision = self.policy.check(call.name, call.arguments, risk)
            if risk > Risk.READ or not decision.allowed:
                self.log.append("Approval", step, id=call.id, name=call.name, risk=risk.name,
                                allowed=decision.allowed, asked=decision.asked, reason=decision.reason)
            if not decision.allowed:
                out = ToolOutput(f"Permission denied for {call.name} ({risk.name}): {decision.reason}. "
                                 "Choose a different approach.", is_error=True)
            else:
                with self.tracer.span("tool", call.name, step) as span:
                    out = self.tools.execute(call, self.ctx)
                    span.ok = not out.is_error
Listing 28Validate, authorise, execute. Every decision above READ writes an Approval event, so the log records who allowed what.
Now try the real classifier on strings built to fool it.

>_
Terminal
~/blog-coding-tutorials

Copy commands
cd c10-agent-harness
../.venv/bin/python - <<'EOF'
from harness.permissions import classify_command
 
for command in ["""python -c "import shutil; shutil.rmtree('/')" """.strip(), "bash deploy.sh",
                "grep sudo notes.txt", "echo 'rm -rf /'"]:
    print(f"{classify_command(command).name:<16} {command}")
EOF
cd ..
Output
· AMD EPYC 7R13 CPU
WORKSPACE_WRITE  python -c "import shutil; shutil.rmtree('/')"
WORKSPACE_WRITE  bash deploy.sh
DANGEROUS        grep sudo notes.txt
DANGEROUS        echo 'rm -rf /'
Nuance

Reading a string cannot tell you what a program will do. The first two run with no prompt, and one of them deletes the filesystem. The last two are DANGEROUS, though they harm nothing. The classifier filters accidents, and the sandbox limits the damage when it is wrong, so you need both.

Checkpoint

test_denied_call_never_executes_and_is_logged shows the tool never ran.
test_hard_ceiling_cannot_be_approved shows an approver cannot lift the ceiling.
Step 10
Build the context from named parts
Goal
Assemble what the model sees each turn from sections, and count the tokens of each one.

In the minimal loop the context was one growing list. A real prompt has parts that change at different rates. The instructions never change. The repository state changes after an edit. The task never changes, but the plan and the step counter do. Only the history grows.

So the system message is rendered fresh each turn, and the history is kept apart from it.

c10-agent-harness/harness/context.py
Python
L58–77
View on GitHub

Copy
class ContextBuilder:
    instructions: str = DEFAULT_INSTRUCTIONS
    sections: dict[str, Section] = field(default_factory=dict)   # e.g. {"repo": repo_section}

    def add_section(self, name: str, fn: Section) -> None:
        self.sections[name] = fn

    def build(self, state: AgentState, history: list[Message], tools: list[dict]) -> Context:
        parts: dict[str, str] = {"instructions": self.instructions}
        for name, fn in self.sections.items():
            text = fn(state)
            if text:
                parts[name] = text
        parts["task"] = task_section(state)  # last in the system message: closest to the history
        system = "\n\n".join(parts.values())
        history_dicts = [m.to_dict() for m in history]
        breakdown = {name: count_tokens(text) for name, text in parts.items()}
        breakdown["tools"] = count_tokens(dumps(tools))
        breakdown["history"] = count_message_tokens(history_dicts)
        return Context([{"role": "system", "content": system}] + history_dicts, tools, breakdown)
Listing 29The builder. Every section gets its own token count, so we can see where the window goes. Sections are plain callables, which is how the next tutorial adds memory without editing the loop.
Run it on the toy repo.

>_
Terminal
~/blog-coding-tutorials

Copy commands
cd c10-agent-harness
../.venv/bin/python - <<'EOF'
from pathlib import Path
from harness import AgentState, ContextBuilder, Message, coding_tools, repo_section
 
state = AgentState("Fix median.", Path("examples/toy_repo"))
ctx = ContextBuilder(sections={"repo": repo_section()}).build(state, [Message("user", "Fix median.")], coding_tools().schemas())
print(ctx.breakdown, "total", ctx.tokens)
print([m["role"] for m in ctx.messages], len(ctx.tools))
EOF
cd ..
Output
· AMD EPYC 7R13 CPU
{'instructions': 100, 'repo': 156, 'task': 18, 'tools': 3160, 'history': 7} total 3441
['system', 'user'] 20
What the model receives on each turn
Part	Tokens at step 1	Rendered	Changes when
instructions	100	Fixed text	Never
repo	156	Repo map and git status	The status changes after an edit
task	18 to 57	Task, plan, step number	The plan changes
tools	3,160	JSON schemas	Never in one run
history	7 at first	All messages so far	Every turn, and it grows
Token counts use a small estimator. It is a regular expression, and it needs no model download.

c10-agent-harness/harness/tokens.py
Python
L14–19
View on GitHub

Copy
_PIECES = re.compile(r"\w+|[^\w\s]")


def count_tokens(text: str) -> int:
    """Estimated token count. Long words count as several tokens, as in BPE."""
    return sum(1 + len(p) // 8 for p in _PIECES.findall(text))
Listing 30The estimate. It is deterministic and fast, which is what a budget needs. The real tokenizer is in the table from step 2.
tools
history
repo
instructions
task

0
1000
2000
3000
4000
5000
budget 4600
3477
1
3585
2
3635
3
3907
4
4011
5
4060
6
4356
7
4457
8
4087
9
4312
10
4337
11
4491
12
4576
13
agent step
Step 2: 3585 estimated tokens: tools 3160, history 115, repo 156, instructions 100, task 54.

Previous
Pause
Next
0.5x
1x
2x
Frame 02 / 13
Figure 6Estimated context size on each step of the demo run from step 19. The note under the chart gives each section's size. Every number comes from the context field of a logged ModelResponse event.
Nuance

The estimate overcounts JSON by 1.89 times, so the blue section is really about 1,676 tokens for the tokenizer we checked. That makes our budgets conservative when the prompt is mostly schemas, and the tool share in this chart too high. Use the estimate for budgets and trends, and use the client's reported usage for cost. Both are in the trace.

Checkpoint

test_context_builder_sections_and_breakdown adds a memory section and sees it in the breakdown.
The total equals the sum of the sections.
Step 11
Add repository search
Goal
Find text, find files and find definitions, without reading the whole repository.

The model cannot read every file. Search lets it pull in only what it needs. We write the reference first, in pure Python, because it has no dependencies and is easy to trust.

c10-agent-harness/harness/search.py
Python
L71–86
View on GitHub

Copy
def search_python(root: Path, pattern: str, glob: str | None = None) -> list[Match]:
    """The reference implementation: slow, dependency-free, obviously correct."""
    try:
        rx = re.compile(pattern)
    except re.error as e:
        raise ToolError(f"invalid regex {pattern!r}: {e}") from None
    out = []
    for p in iter_files(root, glob):
        try:
            text = p.read_text()
        except (UnicodeDecodeError, OSError):
            continue  # binary file
        for i, line in enumerate(text.splitlines(), 1):
            if rx.search(line):
                out.append(Match(str(p.relative_to(root)), i, line))
    return out
Listing 31The reference search. It is slow and obvious, and the faster backends must agree with it.
Then we pick the fastest backend that exists on the machine.

c10-agent-harness/harness/search.py
Python
L89–97
View on GitHub

Copy
def pick_backend(root: Path) -> str:
    if shutil.which("rg"):
        return "ripgrep"
    if shutil.which("git") and (root / ".git").exists():
        return "git-grep"
    return "python"


BACKENDS = {"ripgrep": search_ripgrep, "git-grep": search_gitgrep, "python": search_python}
Listing 32Backend choice: ripgrep if it is installed, then git grep inside a repo, then pure Python.
Text search answers where a string appears. A model usually wants to know where a function is defined and who uses it. Python's ast module gives us that for free.

c10-agent-harness/harness/search.py
Python
L157–163
View on GitHub

Copy
def index_file(path: Path, root: Path) -> FileSymbols:
    rel = str(path.relative_to(root))
    fs = FileSymbols(rel)
    try:
        tree = ast.parse(path.read_text(errors="replace"))
    except SyntaxError:
        return fs
Listing 33The symbol index for one file: top-level functions, classes and methods, with signatures, plus every name the file uses.
find_files is the third tool. It matches paths with a glob, for when the model knows a file's shape and not its contents. Here are all three on the toy repo.

>_
Terminal
~/blog-coding-tutorials

Copy commands
cd c10-agent-harness
../.venv/bin/python - <<'EOF'
from pathlib import Path
from harness.search import find_files, find_symbol, search
from harness.tools import ToolContext
 
ctx = ToolContext(workspace=Path("examples/toy_repo"))
print(search(ctx, "def median"))
print(find_files(ctx, "tests/test_*"))
print(find_symbol(ctx, "median"))
EOF
cd ..
Output
· AMD EPYC 7R13 CPU
stats_lib/core.py:10: def median(xs: list[float]) -> float:
tests/test_stats.py
stats_lib/core.py:10: def median(xs: list[float]) -> float
used in: stats_lib/report.py, tests/test_stats.py
The numbers below come from running over this repository's own Python code.

>_
Terminal
~/blog-coding-tutorials

Copy command
.venv/bin/python c10-agent-harness/benchmarks/bench_overheads.py
Search over 506 Python files and 40,868 lines, AMD EPYC 7R13 CPU. Output of bench_overheads.py.
Operation	Time (ms)	Found
git grep	72.1	62 matches
Pure Python	91.5	62 matches
Symbol index build	666.5	2,707 symbols
Definition lookup	0.38	58 definitions
Nuance

Pure Python is only 1.3 times slower than git grep here, because this repo is small and its files are already cached. Do not expect that ratio on a large repository. find_symbol rebuilds the index on every call, at over half a second here. Caching it is the first thing to fix on a large repository.

Two gaps, stated plainly. The ripgrep backend is written, but ripgrep is not installed on the machine that ran these numbers, and no test covers that path. The plan lists embedding search as optional, and we did not build it. Exercise 1 asks you to add it and to find out whether it helps.

Checkpoint

test_search_backends_agree compares git grep with the reference.
test_symbol_index_definitions_and_references finds median on line 10 of core.py.
Step 12
Build a repository map
Goal
Show the shape of the whole codebase in a few hundred tokens.

Search needs the model to know what to look for. A map tells it what exists. We use the symbol index to render each file as an outline, rank the files, and stop when the budget is spent.

c10-agent-harness/harness/repomap.py
Python
L24–34
View on GitHub

Copy
def rank_files(idx: SymbolIndex, focus: str = "") -> list[tuple[str, float]]:
    """Score = cross-file references to this file's symbols + 5 per symbol named in `focus`."""
    words = set(re.findall(r"\w+", focus.lower()))
    scores: dict[str, float] = {}
    for path, fs in idx.files.items():
        defined = {s.name.split(".")[-1] for s in fs.symbols}
        refs = sum(len(defined & other.names_used) for p, other in idx.files.items() if p != path)
        stem_hits = sum(w in words for w in re.findall(r"\w+", Path(path).stem.lower()))
        named = sum(n.lower() in words for n in defined)
        scores[path] = refs + 5 * (named + stem_hits)
    return sorted(scores.items(), key=lambda kv: (-kv[1], kv[0]))
Listing 34The ranking: how often other files use this file's names, plus a boost for names the task mentions. It is a one-step version of the PageRank ranking in Aider.
c10-agent-harness/harness/repomap.py
Python
L58–72
View on GitHub

Copy
def build_repo_map(root: Path, max_tokens: int = 1024, focus: str = "") -> str:
    """Render ranked file outlines until the token budget is spent."""
    idx = SymbolIndex(root)
    blocks, used, skipped = [], 0, 0
    for path, _ in rank_files(idx, focus):
        block = render_file(idx.files[path])
        cost = count_tokens(block)
        if used + cost > max_tokens:
            skipped += 1
            continue
        blocks.append(block)
        used += cost
    if skipped:
        blocks.append(f"[{skipped} more files not shown; use find_files or search]")
    return "\n".join(blocks)
Listing 35Render until the budget is gone. The last line tells the model that more exists.
>_
Terminal
~/blog-coding-tutorials

Copy commands
cd c10-agent-harness
../.venv/bin/python -c "from pathlib import Path; from harness.repomap import build_repo_map; print(build_repo_map(Path('examples/toy_repo')))"
cd ..
Output
· the toy repo map
stats_lib/core.py
 ├ def mean(xs: list[float]) -> float
 ├ def median(xs: list[float]) -> float
 └ def variance(xs: list[float]) -> float
stats_lib/report.py
 ├ import .core
 └ def summarize(xs: list[float]) -> dict[str, float]
conftest.py
stats_lib/__init__.py
 └ import .core, .report
tests/test_stats.py
 ├ import pytest, stats_lib
 ├ def test_mean()
 ├ def test_median_odd()
 ├ def test_median_even()
 ├ def test_variance()
 ├ def test_empty()
 └ def test_summarize()
On a larger codebase the budget is what makes this useful. This is the map of this repository's Python code, from the same benchmark.

Repo map size against budget, in estimated tokens, 506 Python files
What the model gets	Tokens
All the source code	507,771
Unbudgeted map, every signature	62,579
Map at budget 8192	8,202
File names only	6,002
Map at budget 2048	2,059
Map at budget 512	518
Insight

The full map is still 62,579 tokens, about one eighth of the source. So signatures alone do not solve the problem. The budget and the ranking do. A 2,048 token map costs a third of a plain list of file names, and it shows the most used code with its signatures. Give the model the map first, and let it read files on demand.

Checkpoint

test_repo_map_respects_budget_and_says_what_it_dropped passes at a budget of 45 tokens.
test_repo_map_focus_boosts_named_files shows the task changing the order.
Step 13
Keep a plan outside the history
Goal
A checklist the model maintains, and the harness shows on every turn.

Long tasks lose their thread. A plan helps only if the model keeps seeing it. If the plan sat in the chat history, it would scroll away and later get compacted. So it lives in the agent's state, and the context builder renders it into the system message each turn.

c10-agent-harness/harness/planning.py
Python
L30–49
View on GitHub

Copy
class Plan:
    steps: list[PlanStep] = field(default_factory=list)

    def render(self) -> str:
        return "\n".join(f"{SYMBOL[s.status]} {s.title}" for s in self.steps) or "(no plan yet)"

    @property
    def current(self) -> PlanStep | None:
        return next((s for s in self.steps if s.status == "in_progress"), None)

    def set_from_lines(self, lines: list[str]) -> None:
        steps = []
        for raw in lines:
            m = re.match(r"^\s*(\[[ >x\-]\])\s*(.+)$", raw)
            if not m:
                raise ToolError(f"plan item {raw!r} must start with [ ], [>], [x] or [-]")
            steps.append(PlanStep(m.group(2).strip(), MARKS[m.group(1)]))
        if sum(s.status == "in_progress" for s in steps) > 1:
            raise ToolError("at most one plan item can be in progress ([>])")
        self.steps = steps
Listing 36The plan. It allows one item in progress at a time, which stops a model from marking everything as active.
>_
Terminal
~/blog-coding-tutorials

Copy commands
cd c10-agent-harness
../.venv/bin/python - <<'EOF'
from harness.planning import Plan
from harness.tools import ToolError
 
plan = Plan()
print(plan.render())
plan.set_from_lines(["[x] reproduce", "[>] fix median", "[ ] run the tests"])
print(plan.render())
print("current:", plan.current.title)
try:
    plan.set_from_lines(["[>] one", "[>] two"])
except ToolError as e:
    print("error:", e)
EOF
cd ..
Output
· AMD EPYC 7R13 CPU
(no plan yet)
[x] reproduce
[>] fix median
[ ] run the tests
current: fix median
error: at most one plan item can be in progress ([>])
The tool that changes it is one line of real work: update_plan replaces the whole list. Replacing is simpler than editing items by index, and it makes a model restate where it is.

Checkpoint

test_plan_tool_round_trip passes, including both refusals.
test_compaction_triggers_preserves_task_and_replays shows the task surviving compaction. We build that in step 15.
Step 14
Write every action to an event log
Goal
An append-only JSONL file from which the whole chat history can be rebuilt.

When a run goes wrong, you need to know what happened, in order. So every action becomes one JSON line, written at once. A crash loses at most one line.

c10-agent-harness/harness/events.py
Python
L33–54
View on GitHub

Copy
class EventLog:
    """Append-only JSONL log. `path=None` keeps it in memory (tests, notebooks)."""

    def __init__(self, path: str | Path | None = None):
        self.path = Path(path) if path else None
        self.events: list[Event] = []
        self.subscribers: list[Callable[[Event], None]] = []
        self._t0 = time.monotonic()
        if self.path:
            self.path.parent.mkdir(parents=True, exist_ok=True)
            self.path.write_text("")  # a fresh run starts a fresh file

    def append(self, type: str, step: int, **data: Any) -> Event:
        if type not in EVENT_TYPES:
            raise ValueError(f"unknown event type {type!r}")
        ev = Event(len(self.events), step, round(time.monotonic() - self._t0, 4), type, data)
        self.events.append(ev)
        if self.path:
            with self.path.open("a") as f:  # one write per event: a crash loses at most one line
                f.write(json.dumps(asdict(ev), ensure_ascii=False) + "\n")
        for fn in self.subscribers:
            fn(ev)
Listing 37The log. Each event is written as it happens, and subscribers see it too. Tracing and memory plug in here.
The event types
Event	Written when
UserMessage	The task arrives, or the harness sends feedback on a bad call
ModelResponse	The model replies. Holds calls, parse errors, usage and the context breakdown.
ToolCall, ToolResult	A call starts, and a truncated result comes back
Patch, TestResult	A tool changed a file, or a check finished. Structured, so nothing needs parsing later.
Approval	A permission check above READ, or any denial
Compaction, Checkpoint	The history was summarised, or the tree was saved
Error, Final	A model failure, or the end of the run
Here is one real line from the demo run. Each line is plain JSON, so ordinary tools such as grep and jq work on it.

Output
· results/demo_events.jsonl
{"seq": 7, "step": 2, "t": 0.079, "type": "Approval", "data": {"id": "call_0002", "name": "run_command", "risk": "EXTERNAL", "allowed": false, "asked": true, "reason": "denied by user"}}
The log is the source of truth. The chat history the model sees can be derived from it.

c10-agent-harness/harness/events.py
Python
L72–88
View on GitHub

Copy
    def to_messages(self) -> list[Message]:
        """Rebuild the chat history from events, applying compactions in order."""
        history: list[tuple[int, Message]] = []
        for e in self.events:
            d = e.data
            if e.type == "UserMessage":
                history.append((e.seq, Message("user", d["content"])))
            elif e.type == "ModelResponse":
                calls = [ToolCall(c["name"], c["arguments"], id=c["id"]) for c in d.get("tool_calls", [])]
                history.append((e.seq, Message("assistant", d.get("text", ""), calls)))
            elif e.type == "ToolResult":
                history.append((e.seq, Message("tool", d["content"], tool_call_id=d["id"], name=d["name"])))
            elif e.type == "Compaction":
                # Cut by position: an earlier summary has a later seq than the messages it precedes.
                cut = next(i for i, (s, _) in enumerate(history) if s == d["kept_from_seq"])
                history = [(e.seq, Message("user", d["summary"]))] + history[cut:]
        return [m for _, m in history]
Listing 38Rebuilding the history from events. Each compaction is replayed in order, so the result matches what the model saw at the end of the run.
Test

This is the check that gives the log its value: a.log.to_messages() == [m for _, m in a.history]. It runs in test_event_log_jsonl_round_trip and after every compaction benchmark. A bug here came up during development: a second cut can land before the first summary's sequence number. test_replay_survives_consecutive_compactions keeps it fixed.

>_
Terminal
~/blog-coding-tutorials

Copy commands
cd c10-agent-harness
../.venv/bin/python -m harness.replay results/demo_events.jsonl
cd ..
Output
· the first five events
[  0] step  0  UserMessage   task
      The test suite fails on median for even-length lists. Fix the bug and make all tests pass.
[  1] step  0  Checkpoint    {'sha': '837fa668f030af20792daaa129974b6b859e129a', 'label': 'start of run'}
[  2] step  1  ModelResponse "I'll write a plan before touching anything." -> update_plan  [context ~3477 tok]
[  3] step  1  ToolCall      update_plan(items=['[>] reproduce the failure', '[ ] fi...)
[  4] step  1  ToolResult    update_plan
Checkpoint

The replay prints a readable transcript of a past run.
A history rebuilt from the file equals the live history.
Step 15
Compact the context when it gets too large
Goal
Keep the prompt inside a budget, and keep the facts that are expensive to rediscover.

Every model call sends the whole history again. A run of N steps sends about N squared tokens in total. The benchmark shows it in the table below: doubling from 80 to 160 steps with no budget multiplies total prompt tokens by 3.9.

When the history gets too large we summarise the older part. The rules, in order: task state survives because it is not in the history. Important failures from the dropped turns are kept word for word. Older turns become one line each. Recent turns stay whole, and a cut never separates a call from its result.

c10-agent-harness/harness/compaction.py
Python
L61–88
View on GitHub

Copy
def extractive_summary(messages: list[Message], max_failure_lines: int = 24) -> str:
    """A deterministic summary: one line per tool call, plus verbatim failure heads."""
    results = {m.tool_call_id: m for m in messages if m.role == "tool"}
    lines: list[str] = []
    touched: list[str] = []
    failures: list[str] = []
    for m in messages:
        if m.role == "user" and m.content.startswith(SUMMARY_HEADER):
            old_lines, old_touched, old_failures = _split_summary(m.content)
            lines, touched, failures = lines + old_lines, touched + old_touched, failures + old_failures
        elif m.role == "user" and m.content:
            lines.append(f"- user: {m.content.splitlines()[0][:100]}")
        for c in m.tool_calls:
            r = results.get(c.id)
            head = r.content.strip().splitlines()[0][:100] if r and r.content.strip() else "(no result)"
            lines.append(f"- {c.name}({_short_args(c.arguments)}) -> {head}")
            if c.name in ("edit_file", "write_file", "apply_patch") and "path" in c.arguments:
                touched.append(c.arguments["path"])
            if r is not None and _is_failure(r.content):
                failures += r.content.strip().splitlines()[:6]
    out = [SUMMARY_HEADER] + lines
    if touched:
        out.append("Files edited so far: " + ", ".join(dict.fromkeys(touched)))
    if failures:
        # Most recent failures matter most, so a long list keeps its tail.
        out.append("Important failures (verbatim):")
        out += [f"  {line}" for line in failures[-max_failure_lines:]]
    return "\n".join(out)
Listing 39The summariser. It uses no model: one line per tool call, plus the first lines of each failure. Being deterministic means a test can check it.
c10-agent-harness/harness/agent.py
Python
L124–148
View on GitHub

Copy
    def _build_context(self, step: int) -> Context:
        messages = [m for _, m in self.history]
        context = self.builder.build(self.state, messages, self.tools.schemas())
        if context.tokens <= self.config.context_budget:
            return context
        # Compact down to a target well under the budget, not just under it; otherwise
        # every following turn crosses the line again and pays for another compaction.
        target = int(self.config.context_budget * self.config.compact_to)
        plan = after = None
        for keep in range(self.config.keep_recent_turns, 0, -1):
            plan = plan_compaction(messages, keep, self.summarizer)
            if plan is None:
                continue
            summary_msg = Message("user", plan.summary)
            after = self.builder.build(self.state, [summary_msg] + messages[plan.cut:], self.tools.schemas())
            if after.tokens <= target:
                break
        if plan is None or after is None:
            return context  # nothing old enough to drop; the model sees an over-budget context
        kept_from = self.history[plan.cut][0]
        ev = self.log.append("Compaction", step, summary=plan.summary, kept_from_seq=kept_from,
                             dropped_messages=plan.dropped, tokens_before=context.tokens,
                             tokens_after=after.tokens)
        self.history = [(ev.seq, summary_msg)] + self.history[plan.cut:]
        return after
Listing 40Where it runs in the loop. The target is below the budget on purpose: compacting only just under the line would fire again on the next turn.
This is the real summary from the demo run. It replaced 16 messages, and the context went from 4,609 to 4,087 estimated tokens.

Output
· results/demo_events.jsonl, the Compaction event
[Summary of earlier turns, compacted by the harness]
- user: The test suite fails on median for even-length lists. Fix the bug and make all tests pass.
- update_plan(items=['[>] reproduce the failure', '[ ] find the median ...) -> plan updated:
- run_command(command='pip install pytest') -> Permission denied for run_command (EXTERNAL): denied by user. Choose a different approach.
- run_tests() -> tests: FAIL (4 passed, 2 failed) in 1.23s
- user: Your tool call could not be parsed:
- search(pattern='def median') -> stats_lib/core.py:10: def median(xs: list[float]) -> float:
- read_file(path='stats_lib/core.py') -> 1 | """Small descriptive statistics, written the way real code drifts: mostly right."""
- read_file(path='tests/test_stats.py', start=14, end=16) -> 14 | def test_median_even():
- update_plan(items=['[x] reproduce the failure', '[x] find the median ...) -> plan updated:
Important failures (verbatim):
  Permission denied for run_command (EXTERNAL): denied by user. Choose a different approach.
  tests: FAIL (4 passed, 2 failed) in 1.23s
    tests/test_stats.py:15 [test_median_even] assert 3 == 2.5
    tests/test_stats.py:28 [test_summarize] assert 3 == 2.5
  =================================== FAILURES ===================================
  _______________________________ test_median_even _______________________________
  tests/test_stats.py:15: in test_median_even
Now measure it. The benchmark runs a scripted session of N tool calls, each returning the same file-sized text.

>_
Terminal
~/blog-coding-tutorials

Copy command
.venv/bin/python c10-agent-harness/benchmarks/bench_compaction.py
Output
· results/bench_compaction.txt, AMD EPYC 7R13 CPU
 steps    budget   peak prompt   cumulative  compactions   saved
    10      none          3731        21846            0      0%
    10      4000          3731        21846            0      0%
    10      2000          1986        14170            3     35%
    20      none          7221        78351            0      0%
    20      4000          3830        47834            2     39%
    20      2000          1986        29037            6     63%
    40      none         14201       296061            0      0%
    40      4000          3998       106443            5     64%
    40      2000          1988        60349           14     80%
    80      none         28161      1150281            0      0%
    80      4000          3998       230647           12     80%
    80      2000          1999       123219           31     89%
   160      none         56081      4533921            0      0%
   160      4000          3998       488127           31     89%
   160      2000          2513       288024          106     94%

per-step prompt sizes for the 80-step run saved to results/compaction_series.json

--- long runs: where the budget stops holding ---
 steps    budget   peak prompt  held   cumulative  compactions  last summary
   320      4000          4433    NO      1080826          128          3847
   640      4000          8273    NO      3115706          448          7687
   320      8000          7961   yes      1794749           24          3727
   640      8000          8273    NO      4088445          133          7687
budget 4000: cumulative tokens grow 2.9x from 320 to 640 steps
budget 8000: cumulative tokens grow 2.3x from 320 to 640 steps
no budget
budget 4000
budget 2000
zoom to 5,000
0
10,000
20,000
30,000
1
20
40
60
80
agent step
no budget
budget 4000
budget 2000
Total, no budget
1,150,281
Total, budget 4000
230,647
Total, budget 2000
123,219
Figure 7Prompt tokens per step in the real 80-step run, from results/compaction_series.json. Each drop is one compaction. Turn on the zoom to see the sawtooth. Hover or tap for values.
Insight

While it holds, a budget changes the growth as well as the peak. With no budget, doubling from 80 to 160 steps multiplies the total by 3.9, which is quadratic. With a budget of 4,000 the same doubling multiplies it by 2.1. At 160 steps that saves 89%.

Nuance

A budget holds only while the summary fits inside it. Our summary keeps one line per call and is never dropped, so it grew to 7,687 tokens at 640 steps. There the prompt peaks at 8,273 under both budgets, 4,000 and 8,000.

So the limit depends on the budget. In these runs the summary costs about 12 tokens per call, and the rest of the prompt about 590. A budget B therefore holds up to about (B − 590) / 12 steps: near 120 steps for 2,000, 280 for 4,000 and 620 for 8,000. That rough fit agrees with every row above. A budget of 2,000 holds at 80 steps and fails at 160, 4,000 holds at 160 and fails at 320, and 8,000 holds at 320 and fails at 640.

Past that point every turn compacts and the growth returns. From 320 to 640 steps the total grows 2.9 times at a budget of 4,000 and 2.3 times at 8,000. Those runs also compact 448 and 133 times.

All of this measures token counts only. It says nothing about whether a model would still solve the task after compaction this hard. That needs a real model and an evaluation.

Checkpoint

test_compaction_keeps_recent_turns_whole_and_pairs_intact checks that no result is cut off from its call.
test_second_compaction_extends_the_first shows summaries do not nest.
test_compaction_does_not_refire_every_step checks the target.
Step 16
Truncate giant outputs safely
Goal
A 20,000 line log becomes about 90 lines and keeps its failing assertion, as long as the log fits in capture.

A test run can print 20,000 lines. Pasted into the context, that costs about 300,000 estimated tokens and hides the task. The usual fixes are to keep the start or keep the end. So we test them: one failing assertion at a random place in a synthetic log, 200 times.

>_
Terminal
~/blog-coding-tutorials

Copy command
.venv/bin/python c10-agent-harness/benchmarks/bench_truncation.py
Output
· results/bench_truncation.txt
20000 line log, 200 random failure positions, line budget 120

policy                    tokens shown  lines shown  assertion kept
no truncation                   299999        20000         100.0%
head only                         1808          121           0.5%
tail only                         1800          120           0.0%
head + tail                       1222           82           0.0%
head + tail + rescue              1292           87         100.0%
Every simple policy lost the assertion almost every time. So we add a third source of lines: anything in the middle that looks like an error, with one line of context on each side.

c10-agent-harness/harness/truncation.py
Python
L40–86
View on GitHub

Copy
def truncate_output(text: str, max_lines: int = 120, max_line_chars: int = 400,
                    head: int = 30, tail: int = 50, max_rescued: int = 30,
                    spill_path: Path | None = None, spill_name: str | None = None) -> Truncated:
    """Head + tail + rescued error lines. `max_lines` bounds the shown line count.

    If `spill_path` is given, `text` is written there and the footer tells the model to
    read `spill_name` (the workspace-relative path) for the rest. If capture already lost
    bytes before `text` was made, the footer and the spill file both say how many.
    """
    lines = [ln if len(ln) <= max_line_chars else ln[:max_line_chars] + f" ...[{len(ln) - max_line_chars} chars]"
             for ln in text.splitlines()]
    n = len(lines)
    if n <= max_lines:
        return Truncated("\n".join(lines), n, n, 0, truncated=False)

    head, tail = min(head, max_lines // 3), min(tail, max_lines // 2)
    keep = set(range(head)) | set(range(n - tail, n))
    rescued = 0
    budget = min(max_rescued, max_lines - len(keep))
    for i in range(head, n - tail):
        if rescued >= budget:
            break
        if ERROR_PATTERNS.search(lines[i]):
            for j in (i - 1, i, i + 1):
                if head <= j < n - tail and j not in keep and rescued < budget:
                    keep.add(j)
                    rescued += 1

    out: list[str] = []
    prev = -1
    for i in sorted(keep):
        if i != prev + 1:
            out.append(f"... [{i - prev - 1} lines omitted] ...")
        out.append(lines[i])
        prev = i
    dropped = capture_dropped_bytes(text)
    lost = f"; {dropped} bytes were dropped from the middle during capture and are lost" if dropped else ""
    if spill_path is not None:
        spill_path.parent.mkdir(parents=True, exist_ok=True)
        spill_path.write_text(f"[incomplete: {dropped} bytes were dropped during capture]\n{text}" if dropped else text)
        count, saved = ("kept", "kept") if dropped else ("total", "full")
        name = spill_name or spill_path.name
        out.append(f"[output truncated: {n} lines {count}{lost}; {saved} text saved to {name}, "
                   f"read it with read_file if you need more]")
    else:
        out.append(f"[output truncated: showing {len(keep)} of {n} lines{lost}]")
    return Truncated("\n".join(out), n, len(keep), rescued, truncated=True)
Listing 41Head, tail and rescued lines. The footer says what was dropped, including bytes that capture lost before this function ran. It can also save the text to a file the model can read.
head only
tail only
head + tail
head + tail + rescue
Failure at line
12,000
200 FAILED lines earlier in the log
line 0
line 20,000
Lines shown
87
Lines rescued
4
Assertion kept
yes
tests/test_mod0.py::test_case_0 PASSED [  0%]
tests/test_mod7.py::test_case_1 PASSED [  0%]
tests/test_mod14.py::test_case_2 PASSED [  0%]
... [11968 lines omitted] ...
tests/test_mod26.py::test_case_11998 PASSED [ 59%]
    assert median([4, 1, 3, 2]) == 2.5
E       AssertionError: assert 3 == 2.5
tests/test_mod7.py::test_case_12001 PASSED [ 60%]
... [7948 lines omitted] ...
tests/test_mod26.py::test_case_19998 PASSED [ 99%]
tests/test_mod33.py::test_case_19999 PASSED [ 99%]
[output truncated: showing 84 of 20000 lines]
Figure 8The policy running in your browser, on a 20,000 line log. This is a JavaScript port of truncate_output. The panel shows an excerpt of the kept lines. Kept spans on the strip are drawn wider than scale. It does not model the 1 MB capture limit described below.
Nuance

The 100% has an easy condition: this log holds one failure. Rescue has a budget of 30 lines and spends it from the top. So 200 earlier FAILED lines use it up and the assertion is lost. Tick the box in the figure to see it, or run the snippet below.

>_
Terminal
~/blog-coding-tutorials

Copy commands
cd c10-agent-harness
../.venv/bin/python - <<'EOF'
from harness.truncation import truncate_output
 
lines = [f"tests/t.py::test_{i} PASSED" for i in range(20000)]
lines[15000] = "E       AssertionError: assert 3 == 2.5"
t = truncate_output("\n".join(lines))
print("one failure:     assertion kept", "assert 3 == 2.5" in t.text, "| rescued lines", t.rescued_lines)
for i in range(1000, 1200):
    lines[i] = f"tests/t.py::test_{i} FAILED"
t = truncate_output("\n".join(lines))
print("200 more before: assertion kept", "assert 3 == 2.5" in t.text, "| rescued lines", t.rescued_lines)
EOF
cd ..
Output
· AMD EPYC 7R13 CPU
one failure:     assertion kept True | rescued lines 3
200 more before: assertion kept False | rescued lines 30
Break it

The benchmark calls truncate_output directly. Through the real run_command, capture from step 5 runs first and keeps at most 1 MB per stream. A longer log loses its middle before rescue ever sees it, and no pattern can bring that back.

>_
Terminal
~/blog-coding-tutorials

Copy commands
cd c10-agent-harness
../.venv/bin/python - <<'EOF'
import tempfile
from pathlib import Path
from harness.sandbox import LocalSandbox
from harness.shell import run_command
from harness.tools import ToolContext
 
gen = """
for i in range(20000):
    if i == 10000:
        print('E       AssertionError: assert 3 == 2.5')
    else:
        print(f'tests/test_mod.py::test_case_{i} PASSED '.ljust(WIDTH, '.'))
"""
for width in (47, 100):                        # 960 KB and 2 MB of output
    with tempfile.TemporaryDirectory() as tmp:
        ws = Path(tmp)
        (ws / "gen.py").write_text(f"WIDTH = {width}\n" + gen)
        box = LocalSandbox(ws)
        out = run_command(ToolContext(workspace=ws, sandbox=box), f"{box.python} gen.py").content
        print(f"width {width}: assertion kept {'AssertionError' in out}")
        print("\n".join(out.splitlines()[-2:]))
        saved = next((ws / ".harness/outputs").glob("*")).read_text()
        print("in the saved file:", "AssertionError" in saved)
EOF
cd ..
Output
· AMD EPYC 7R13 CPU
width 47: assertion kept True
[output truncated: 20000 lines total; full text saved to .harness/outputs/001-stdout.txt, read it with read_file if you need more]
[0.12s, 959992 B stdout, 0 B stderr]
in the saved file: True
width 100: assertion kept False
[output truncated: 9904 lines kept; 1019887 bytes were dropped from the middle during capture and are lost; kept text saved to .harness/outputs/002-stdout.txt, read it with read_file if you need more]
[0.14s, 2019939 B stdout, 0 B stderr]
in the saved file: False
At 960 KB everything works. At 2 MB the assertion is gone from the observation and from the saved file. The footer says so: it reports the dropped bytes and says kept text, not full text, and the saved file's first line says it is incomplete. run_tests goes through the same capture, so its details can lose an assertion too, and it adds the same note.

Truncation happens twice. The shell tool truncates each stream as it formats the result. The loop then applies a limit to every observation, whatever tool produced it, because one forgotten tool should not be able to fill the context.

Checkpoint

test_truncation_keeps_head_tail_and_rescues_errors passes.
test_giant_output_stays_in_budget runs a 50,000 line command through the shell tool.
test_footer_and_spill_tell_the_truth_when_capture_dropped_bytes checks the footer and the saved file.
Step 17
Add git status, diff, log, revert and checkpoint
Goal
Let the agent save and restore the working tree as often as it likes, without touching the user's branch.

Status, diff and log are thin wrappers around git. Checkpoints need more thought. The agent needs an undo button, and a commit on the user's branch is the wrong way to get one. It would move HEAD and show up in their history. So we write a commit object using a temporary index, and store it under a private ref.

c10-agent-harness/harness/git_tools.py
Python
L42–55
View on GitHub

Copy
def create_checkpoint(root: Path, label: str) -> str:
    """Snapshot the working tree (tracked + untracked, minus ignored). Returns the commit sha."""
    with tempfile.TemporaryDirectory() as tmp:
        env = {"GIT_INDEX_FILE": str(Path(tmp) / "index"),
               "GIT_AUTHOR_NAME": "harness", "GIT_AUTHOR_EMAIL": "harness@example.com",
               "GIT_COMMITTER_NAME": "harness", "GIT_COMMITTER_EMAIL": "harness@example.com"}
        git(root, "add", "-A", env=env)
        tree = git(root, "write-tree", env=env).strip()
    head = git(root, "rev-parse", "--verify", "-q", "HEAD", check=False).strip()
    parent = ["-p", head] if head else []
    sha = git(root, "commit-tree", tree, *parent, "-m", f"harness checkpoint: {label}", env=env).strip()
    n = len(list_checkpoints(root))
    git(root, "update-ref", f"{REF_PREFIX}{n:03d}", sha)
    return sha
Listing 42A checkpoint. GIT_INDEX_FILE points git at a throwaway index, so the user's staging area stays as it was. The ref keeps the commit from being garbage collected.
c10-agent-harness/harness/git_tools.py
Python
L63–72
View on GitHub

Copy
def restore_checkpoint(root: Path, sha: str) -> list[str]:
    """Make the working tree equal the checkpoint. Returns paths that were deleted."""
    git(root, "cat-file", "-e", f"{sha}^{{commit}}")
    in_checkpoint = set(git(root, "ls-tree", "-r", "--name-only", sha).splitlines())
    present = set(git(root, "ls-files", "--cached", "--others", "--exclude-standard").splitlines())
    removed = sorted(p for p in present - in_checkpoint if (Path(root) / p).exists())
    for p in removed:
        (Path(root) / p).unlink()
    git(root, "restore", f"--source={sha}", "--worktree", "--", ".")
    return removed
Listing 43Restoring. git restore brings back tracked content. It would leave new files behind, so we delete those first.
>_
Terminal
~/blog-coding-tutorials

Copy commands
cd c10-agent-harness
../.venv/bin/python - <<'EOF'
import tempfile
from pathlib import Path
from harness.git_tools import create_checkpoint, git, init_repo, list_checkpoints, restore_checkpoint
 
with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)
    (root / "a.py").write_text("a = 1\n")
    init_repo(root)
    head = git(root, "rev-parse", "HEAD")
    sha = create_checkpoint(root, "before the agent")
    (root / "a.py").write_text("broken\n")
    (root / "junk.txt").write_text("x\n")
    print("status:", git(root, "status", "--short").splitlines())
    print("removed:", restore_checkpoint(root, sha))
    print("status:", repr(git(root, "status", "--short")))
    print("HEAD moved:", git(root, "rev-parse", "HEAD") != head, " checkpoints:", len(list_checkpoints(root)))
EOF
cd ..
Output
· AMD EPYC 7R13 CPU
status: [' M a.py', '?? junk.txt']
removed: ['junk.txt']
status: ''
HEAD moved: False  checkpoints: 1
The agent also saves a checkpoint by itself at the start of each run, so even a bad run has a way back. That event is the second line of the demo log.

Nuance

revert_to_checkpoint is marked WORKSPACE_WRITE, so it runs with no prompt, and it discards every later edit. That is fine for an agent's own work in a temporary copy. In a user's real checkout with uncommitted changes, you may want to raise its risk. The checkpoint at the start of the run is what keeps those changes recoverable.

Checkpoint

test_checkpoint_does_not_touch_head_or_index passes.
test_restore_undoes_edits_and_new_files covers edits, deletions and new files.
Step 18
Trace time, tokens and failures
Goal
Answer the questions you ask after a bad run: how many calls, how many tokens, which tool was slow, how many retries.

The event log says what happened. A trace says what it cost. There is one span per model call and one per tool call.

c10-agent-harness/harness/tracing.py
Python
L35–45
View on GitHub

Copy
    def span(self, kind: str, name: str, step: int) -> Iterator[Span]:
        s = Span(kind, name, step)
        t0 = time.perf_counter()
        try:
            yield s
        except Exception as e:
            s.ok, s.error = False, f"{type(e).__name__}: {e}"
            raise
        finally:
            s.duration_s = time.perf_counter() - t0
            self.spans.append(s)
Listing 44A span is a context manager. The finally records the time even if the body raises.
This is the table at the end of the demo run. It covers model calls, tool calls, tokens, latency, failures and retries.

Output
· results/demo_output.txt, the final summary only, AMD EPYC 7R13 CPU
model calls         13   latency    0.018s
tool calls          11   latency    1.849s
prompt tokens    53343   completion tokens 863
retries              0   failures 2

tool                   calls  fail   latency
edit_file                  2     1    0.003s
git_diff                   1     0    0.006s
read_file                  2     0    0.001s
run_tests                  2     1    1.812s
search                     1     0    0.028s
update_plan                3     0    0.000s
The model latency is close to zero because the model is a script. That makes this useful as a measure of the harness itself. bench_overheads.py runs 200 steps with a no-op tool.

Harness overhead per step
200 steps in 0.223s: 1.11 ms per step   (AMD EPYC 7R13, 8 threads)
Insight

The harness costs about a millisecond per step. A real model call takes seconds: about 6.7 seconds per call in our CPU run in step 19. So you do not need to optimise the loop. In the table above, almost all of the tool time is run_tests. A slow agent is a slow model or a slow test suite, and the trace tells you which.

Checkpoint

test_tracer_summary_counts_tokens_and_failures passes.
test_transient_errors_retry_and_are_traced shows two retries in the summary.
Step 19
Assemble the agent and fix a real bug
Goal
Inspect, search, edit, test, see the failure, repair and verify, with every piece from the earlier steps in the loop.

Here is the loop again. Compare it with Listing 1.

c10-agent-harness/harness/agent.py
Python
L80–120
View on GitHub

Copy
    def run(self, task: str) -> AgentResult:
        self.state.task = task
        self._append_message(self.log.append("UserMessage", 0, content=task).seq, Message("user", task))
        if self.config.checkpoint_on_start and is_repo(self.workspace):
            sha = create_checkpoint(self.workspace, "start of run")
            self.log.append("Checkpoint", 0, sha=sha, label="start of run")

        protocol_errors = 0
        for step in range(1, self.config.max_steps + 1):
            self.state.step = step
            context = self._build_context(step)
            try:
                response = self._call_model(context, step)
            except ModelError as e:
                self.log.append("Error", step, kind="model", message=str(e))
                return self._finish("model_error", str(e), step)
            ev = self.log.append("ModelResponse", step, text=response.text,
                                 tool_calls=[{"id": c.id, "name": c.name, "arguments": c.arguments}
                                             for c in response.tool_calls],
                                 parse_errors=response.parse_errors,
                                 usage={"prompt": response.usage.prompt_tokens,
                                        "completion": response.usage.completion_tokens},
                                 context=context.breakdown)
            self._append_message(ev.seq, response.to_message())

            if response.final:
                self.log.append("Final", step, text=response.text)
                return self._finish("done", response.text, step)

            step_had_protocol_error = bool(response.parse_errors)
            for call in response.tool_calls:
                step_had_protocol_error |= self._run_tool(call, step)
            if response.parse_errors:
                feedback = format_call_errors(None, response.parse_errors)
                ev = self.log.append("UserMessage", step, content=feedback, kind="feedback")
                self._append_message(ev.seq, Message("user", feedback))

            protocol_errors = protocol_errors + 1 if step_had_protocol_error else 0
            if protocol_errors >= self.config.max_protocol_errors:
                return self._finish("protocol_errors", "too many malformed tool calls in a row", step)
        return self._finish("max_steps", "step budget exhausted", self.config.max_steps)
Listing 45The production loop. It has the same shape as the eight lines, and the same stop rule. Everything else is a guard.
The eight-line loop had one exit. This one has four. The run can finish, run out of steps, hit too many protocol errors, or hit a permanent model error. Transient model errors, such as a rate limit, retry with backoff inside _call_model.

The demo
The toy repo has one real bug: median returns the upper middle value for an even-length list. The demo gives the scripted model a task and a script with three mistakes in it. It tries a forbidden install, writes broken JSON and quotes a line from memory. The script decides what the model says. The harness decides what happens next.

>_
Terminal
~/blog-coding-tutorials

Copy command
.venv/bin/python c10-agent-harness/scripts/demo_fix_test.py
Before the first model call
events 0–1 of 50
context not built yet

Model says
(no model call yet)

Events written to the log
0
UserMessage
task: The test suite fails on median for even-length lists. Fix the bug and make all tests pass.
1
Checkpoint
start of run
Plan
(no plan yet)
Tests
not run yet

stats_lib/core.py
bug present

The task arrives. Before anything else the harness saves a checkpoint of the working tree, so the run can be undone.

Previous
Pause
Next
0.5x
1x
2x
Frame 01 / 14
Figure 9The real demo run, one frame per agent step, built from results/demo_events.jsonl. The bar shows the context against the 4,600 token budget.
Every mistake was handled in its own way. The install became a denial, the JSON became a parse error, and the stale quote became a helpful refusal. None of them stopped the run, and the task finished in 13 steps.

Nuance

This demo shows that the harness handles these failures correctly. It does not show that a model would make good choices. The model is a script, and we wrote the script to make those mistakes and recover from them.

A real model
So we ran a real one. HFLocalModel follows the same interface. The chat template renders the tool schemas into the prompt. It generates greedily, and the same parser reads the text. This is the only part of the tutorial with tensors.

c10-agent-harness/harness/models/hf_local.py
Python
L46–66
View on GitHub

Copy
    def complete(self, messages: list[dict], tools: list[dict]) -> ModelResponse:
        import torch

        self.last_prompt = self.render(messages, tools)
        ids = self.tokenizer(self.last_prompt, return_tensors="pt").input_ids.to(self.device)
        # ids: (1, T_prompt) token ids
        t0 = time.perf_counter()
        with torch.no_grad():
            out = self.model.generate(ids, max_new_tokens=self.max_new_tokens, do_sample=False,
                                      pad_token_id=self.tokenizer.eos_token_id)
        # out: (1, T_prompt + T_new); the reply is the tail
        new = out[0, ids.shape[1]:]
        # <tool_call> is a plain added token in Qwen's vocab, but skip_special_tokens would also
        # drop it in some tokenizers, so decode everything and strip the end markers ourselves.
        text = self.tokenizer.decode(new, skip_special_tokens=False)
        for marker in ("<|im_end|>", "<|endoftext|>", "<|eot_id|>"):
            text = text.split(marker)[0]
        resp = response_from_text(text.strip(), Usage(ids.shape[1], int(new.shape[0])))
        resp.raw = text
        self.last_latency_s = time.perf_counter() - t0
        return resp
Listing 46A local Hugging Face model as a client. The comments state the shapes.
Tensors in one model call
Tensor	Shape	Meaning
ids	(1, T_prompt)	The rendered prompt, tool schemas included, as token ids.
out	(1, T_prompt + T_new)	What generate returns: the prompt, then the reply.
new	(T_new,)	The reply only. We decode this.
What generate does in
The mechanics of LLM inference
>_
Terminal
~/blog-coding-tutorials

Copy command
.venv/bin/python c10-agent-harness/scripts/run_hf_agent.py --device cpu
Output
· results/hf_output.txt, Qwen2.5-0.5B on an AMD EPYC 7R13 CPU, 8 threads. We drop the wrapper's hardware and exit lines.
model: Qwen/Qwen2.5-0.5B-Instruct on cpu, 494M parameters
[  0] step  0  UserMessage   task
      The test suite fails on median for even-length lists. Find the bug in stats_lib/core.py, fix it with edit_file, and run run_tests to check.
[  1] step  0  Checkpoint    {'sha': '73f991f6930c8dcf8d811210d7f0284301b37e1d', 'label': 'start of run'}
[  2] step  1  ModelResponse '' -> edit_file  [context ~1345 tok]
[  3] step  1  ToolCall      edit_file(path='stats_lib/core.py', search='median(odd)', replace='median(even)', replace_all=True)
[  4] step  1  Approval      edit_file risk=WORKSPACE_WRITE allowed=True (auto-approved (WORKSPACE_WRITE <= WORKSPACE_WRITE))
[  5] step  1  ToolResult    ERROR edit_file
      Error: read core.py before editing it
[  6] step  2  ModelResponse "I see that there was an error when trying to open 'stats_lib/core.py'." -> (final answer)  [context ~1407 tok]
[  7] step  2  Final         {'text': "I see that there was an error when trying to open 'stats_lib/core.py'. Let's try again."}

status: done after 2 steps
model calls          2   latency   13.457s
tool calls           1   latency    0.000s
prompt tokens     2239   completion tokens 68
retries              0   failures 1

tool                   calls  fail   latency
edit_file                  1     1    0.000s

bug fixed: False
test runs: []
This is the honest result. The model did not fix the bug. It tried an edit on its first move, without reading the file, and with a search string that does not exist. The harness refused it for being unread. The model replied in plain text that it would try again, and plain text means the run is over. The status says done, and the bug is still there.

Nuance

done means the model stopped calling tools. It does not mean the task succeeded. This is why the script checks the file and the test runs by itself, and prints bug fixed: False. A harness reports what happened. Deciding whether it worked is a separate job, and it should not rely on the model's word. This is a single run of a 0.5B parameter model, so it says little about what larger models do.

Grading agents properly in
The agent evaluation playbook
Any server that speaks the OpenAI chat format also works, through OpenAICompatModel. It uses only the standard library, and reads its settings from the environment so that keys stay out of code and logs.

>_
Terminal
~/blog-coding-tutorials

Copy commands
export OPENAI_BASE_URL=http://localhost:8000/v1
export OPENAI_API_KEY=...
export HARNESS_MODEL=your-model-name
.venv/bin/python c10-agent-harness/scripts/run_openai_agent.py
We have not run this client against a real model, so we have no numbers for it. The tests run it against a small fake HTTP server in the same process. They cover the request format, the mapping of errors to retries, and bad JSON in the arguments. results/openai_stub_output.txt is a full run against a local stub that replays scripted replies. It tests the client and the loop, and it says nothing about any real model.

Checkpoint

test_end_to_end_fixes_the_failing_test goes from 2 failed to 6 passed with real pytest.
The demo ends with status: done after 13 steps and writes 50 events.
The minimal loop and the full agent compared
Rows are the failures we met. Columns show what each loop does about them. Read down the middle column to see why each piece exists. The last column names the test that checks each row.

What happens when something goes wrong
Failure	Eight-line loop	Full agent	Built in	Test
Unknown tool name	KeyError, run dies	Error lists the real names	Step 3	test_validation_errors_go_back_and_the_model_recovers
Malformed JSON	Spins with no feedback	Parse error returned, four strikes	Step 3	test_too_many_protocol_errors_stops_the_run
Tool raises	Run dies	Short report to the model	Step 3	test_tool_bug_does_not_kill_the_loop
Stale edit	Writes it anyway	Refused, read again	Step 4	test_stale_context_is_refused
Command hangs	Blocks forever	Group killed, status reported	Step 5	test_timeout_kills_the_whole_process_group
Dangerous command	Runs	Asks, and a denial is an observation	Step 9	test_denied_call_never_executes_and_is_logged
Huge output	All in the context	Head, tail and rescued errors, within the 1 MB capture	Step 16	test_giant_observation_is_truncated_by_the_loop
Long run	Quadratic cost	Compaction caps the prompt until the summary outgrows the budget	Step 15	test_compaction_triggers_preserves_task_and_replays
Rate limit	Run dies	Retry with backoff	Step 19	test_transient_errors_retry_and_are_traced
Crash midway	Everything is lost	History rebuilt from the log	Step 14	test_event_log_jsonl_round_trip
The pattern to notice: almost none of this is about the model. Most of the eight-line loop's failures are the harness not telling the model what went wrong, or not limiting what a wrong move can do.

Run everything
The final folder, and every command that produced a number in this post.

c10-agent-harness/
final tree
c10-agent-harness/
├── README.md  # how to run everything, results table
├── conftest.py
├── harness/  # the package
│   ├── __init__.py
│   ├── agent.py  # step 19: the full loop
│   ├── compaction.py  # step 15: summarise old turns
│   ├── context.py  # step 10: what the model sees
│   ├── editing.py  # step 6: edit formats and the applier
│   ├── events.py  # step 14: the JSONL event log
│   ├── fs_tools.py  # step 4: read, list, write, read-before-write
│   ├── git_tools.py  # step 17: status, diff, log, checkpoints
│   ├── loop_minimal.py  # step 1: the eight-line loop
│   ├── messages.py  # step 1: messages, calls, responses
│   ├── parsing.py  # step 3: text to structured calls
│   ├── permissions.py  # step 9: risk levels and the policy
│   ├── planning.py  # step 13: the checklist
│   ├── replay.py  # step 14: log to transcript
│   ├── repomap.py  # step 12: the repository map
│   ├── sandbox.py  # steps 5 and 8: process core, both backends
│   ├── search.py  # step 11: text search and symbols
│   ├── shell.py  # step 5: the shell tool
│   ├── tokens.py  # step 10: the token estimate
│   ├── tools.py  # step 2: schemas, validation, execution
│   ├── toolset.py  # step 19: the default tools and presets
│   ├── tracing.py  # step 18: spans and the summary
│   ├── truncation.py  # step 16: giant outputs
│   ├── verify.py  # step 7: tests, lint, typecheck, build
│   └── models/  # step 1 and 19: one interface, three clients
│       ├── __init__.py
│       ├── base.py
│       ├── hf_local.py
│       ├── openai_compat.py
│       └── scripted.py
├── examples/
│   └── toy_repo/  # a small project with one real bug
├── scripts/  # runnable entry points
│   ├── compare_trusted.py
│   ├── demo_docker_sandbox.py
│   ├── demo_fix_test.py
│   ├── minimal_loop.py
│   ├── run_hf_agent.py
│   ├── run_openai_agent.py
│   └── show_schemas.py
├── benchmarks/  # scripts that print the tables in this post
│   ├── bench_compaction.py
│   ├── bench_edit_formats.py
│   ├── bench_overheads.py
│   └── bench_truncation.py
├── tests/  # pytest suite
│   ├── helpers.py
│   ├── test_agent.py
│   ├── test_docker_sandbox.py
│   ├── test_editing.py
│   ├── test_fs_shell_sandbox.py
│   ├── test_git_models.py
│   ├── test_repo_context.py
│   ├── test_tools_and_parsing.py
│   └── test_verify_permissions.py
└── results/  # saved real outputs
    ├── bench_compaction.txt
    ├── bench_edit_formats.txt
    ├── bench_overheads.txt
    ├── bench_truncation.txt
    ├── compaction_series.json
    ├── compare_trusted.txt
    ├── demo_events.jsonl
    ├── demo_output.txt
    ├── docker_sandbox.txt
    ├── hf_events.jsonl
    ├── hf_output.txt
    ├── minimal_loop.txt
    ├── openai_stub_output.txt
    └── schemas.txt
>_
Run it all
~/blog-coding-tutorials

Copy commands
.venv/bin/python -m pytest c10-agent-harness -m "not slow and not gpu and not network"
.venv/bin/python c10-agent-harness/scripts/minimal_loop.py
.venv/bin/python c10-agent-harness/scripts/show_schemas.py --tokenizer Qwen/Qwen2.5-0.5B-Instruct
.venv/bin/python c10-agent-harness/scripts/demo_fix_test.py
.venv/bin/python c10-agent-harness/scripts/run_hf_agent.py --device cpu
.venv/bin/python c10-agent-harness/scripts/demo_docker_sandbox.py
.venv/bin/python c10-agent-harness/scripts/compare_trusted.py
.venv/bin/python c10-agent-harness/benchmarks/bench_edit_formats.py --trials 200
.venv/bin/python c10-agent-harness/benchmarks/bench_compaction.py
.venv/bin/python c10-agent-harness/benchmarks/bench_truncation.py
.venv/bin/python c10-agent-harness/benchmarks/bench_overheads.py
On an AMD EPYC 7R13 with Docker present, the offline suite gives 178 passed in about 33 seconds. With the Docker daemon out of reach it gives 159 passed and 19 skipped, each with its reason.

The offline set leaves out 2 tests marked network, which download from the Hugging Face Hub, and one of those is also marked slow because it loads Qwen2.5-0.5B on CPU. Both passed before the last truncation fix and were not rerun after it, because they do not use that code. Nothing in this tutorial needs a GPU.

The scripts overwrite their files in results/, so your numbers replace ours. Use git checkout on that folder to get ours back.

Key insights and nuances
The first failure of a naive loop is silence. In the eight-line loop, none of the three failures reach the model. Telling it what went wrong is most of what the first few steps add. Step 1
Tools have a price on every turn. Twenty schemas cost 1,676 real tokens before the task is read. The toolset is a design decision. Step 2
The dangerous edit format is the one that never refuses. Whole-file rewrite had 600 silent corruptions of 1,400. Search/replace had none, at about a twentieth of the tokens. Step 6
Tolerance is where corruption enters. The first reindent added 66 and 93 silent corruptions to the two formats that repair indentation, and fixing it took both to zero. Each repair needs its own test. Step 6
A local sandbox is not a wall. read_file refuses a path outside the workspace, and cat through the shell reads it with no prompt. Docker fixes this at a cost of about 412 ms per command against 13 ms. Step 8
Reading a command string cannot tell you what it does. An rmtree('/') inside python -c classifies as a workspace write, and grep sudo as dangerous. You need the sandbox as well. Step 9
A budget changes the growth while it holds. Doubling from 80 to 160 steps multiplies total tokens by 3.9 with no budget and 2.1 with a budget of 4,000, a saving of 89%. Step 15
The budget's limit depends on the budget. The summary keeps one line per call and is never dropped, about 12 tokens per call here. A budget of 2,000 fails by 160 steps, 4,000 by 320 and 8,000 by 640. Step 15
Rescue is only as good as its budget. It kept the assertion 100% of the time with one failure in the log, and lost it when 200 other failures came first. Step 16
Capture runs before truncation. Past 1 MB per stream the middle of the output is gone, from the observation and from the saved file. The footer reports the lost bytes. Step 16
done is not success. The real model's run ended with status done and the bug still there. Check the outcome separately. Step 19
Exercises
Add embedding search, and test whether it helps
Hard Add a fourth backend that embeds code chunks and ranks by cosine similarity. Build a small set of questions with known answers about this repo, and compare it with find_symbol and search on how often the right file comes first. Report the case where it loses.
Hint
Measure real slip rates
Hard The edit benchmark simulates its slips. Log every edit_file and apply_patch call from a real model over 50 small tasks, and sort the failures into the same rows. Then reweight the totals table. Does your choice of default format change?
Keep the assertion when the log is flooded
Medium Rescue spends its 30 lines from the top, so 200 earlier failures push out the assertion in step 16. Change the budget so it covers each kind of line, or the start and the end of the matches. Rerun the flood case, and check that the one-failure case stays at 100%.
Hint
Close the shell gap in LocalSandbox
Medium On Linux, try unshare --mount with a bind mount, or Landlock, so that cat ../secret.txt fails. Measure the extra cost per command against the 13 ms baseline and the 412 ms Docker figure.
A model-written summary
Medium Agent accepts a summarizer argument. Write one that asks the model to summarise, keeping extractive_summary as a fallback. Compare the peak at 640 steps and budget 4,000 with the 8,273 in step 15. What does each summary forget?
Continue reading
Inside an AI agent harness: the design reasoning behind each piece, and how production harnesses differ.
How language models learn to use tools: how a model comes to write the calls this harness parses.
The agent evaluation playbook: how to decide whether a run really succeeded.
Add Memory and Context Engineering to the Agent: the next tutorial. It extends this harness through its context sections and event subscribers, without editing the loop.
Train an Agent With Reinforcement Learning: the last tutorial, which trains a policy in an environment with these tool shapes.
References
Grouped by topic. Every entry links to its primary source.

Agent harnesses
SWE-agent: Agent-Computer Interfaces Enable Automated Software Engineering · Yang et al., 2024 · why the tool interface matters as much as the model
OpenHands: An Open Platform for AI Software Developers as Generalist Agents · Wang et al., 2024 · an event stream as the core of an agent
mini-swe-agent · a small working agent to read next to this one
Editing and repository maps
Aider: edit formats · the search/replace and diff formats in real use
Aider: unified diffs make GPT-4 Turbo 3X less lazy · flexible patching, and the lazy rewrite slip
Aider: repository map · the ranked map our step 12 simplifies
git apply · the trusted applier we compare with
Tool calling formats
Hermes function calling · Nous Research · the <tool_call> format
Qwen: function calling · the same format in the model we ran
Transformers: tools in chat templates · how schemas reach the prompt, and get_json_schema
Processes and sandboxes
Python subprocess · start_new_session and the behaviour of timeout
unshare(1) · the network namespace behind LocalSandbox on Linux
docker container run · the flags in docker_argv
blog-coding-tutorials: c10-agent-harness · the code for this tutorial
Use and attribution

Cite this article
Srinivasan, A. (2026, August 23). Build an Agent Harness From Scratch [Blog post]. https://srini-anirudh.github.io/blogs/build-an-agent-harness-from-scratch/

@misc{srinivasan2026agentharness,
  author       = {Srinivasan, Anirudh},
  title        = {Build an Agent Harness From Scratch},
  year         = {2026},
  month        = {Aug},
  howpublished = {Blog post},
  url          = {https://srini-anirudh.github.io/blogs/build-an-agent-harness-from-scratch/},
  note         = {Published August 23, 2026; updated September 13, 2026}
}

Copy BibTeX
Anirudh Srinivasan · Build an Agent Harness From Scratch

Anirudh Srinivasan
Email
GitHub
LinkedIn
Google Scholar
X
Resume
Contents
The plan
Step 1: the minimal loop
Step 2: the tool registry
Step 3: structured tool calls
Step 4: filesystem tools
Step 5: the shell tool
Step 6: edit formats
Step 7: verification tools
Step 8: the sandbox
Step 9: the permission layer
Step 10: the context builder
Step 11: repository search
Step 12: the repository map
Step 13: planning state
Step 14: the event log
Step 15: context compaction
Step 16: output truncation
Step 17: git integration
Step 18: tracing
Step 19: the whole agent
The minimal loop and the full agent compared
Run everything
Key insights and nuances
Exercises
Continue reading
References
Build progress

Step 19 of 19

01
The minimal loop
02
The tool registry
03
Structured tool calls
04
Filesystem tools
05
The shell tool
06
Edit formats
07
Verification tools
08
The sandbox
09
The permission layer
10
The context builder
11
Repository search
12
The repository map
13
Planning state
14
The event log
15
Context compaction
16
Output truncation
17
Git integration
18
Tracing
19
The whole agent
agent.py
hf_local.py



Promo | 60% Off
Last chance! 60% off DataCamp Premium

Sale ends in

5d
09h
43m
55s
Buy Now

Skip to main content
Blogs
Tutorials
docs
Podcasts
Cheat Sheets
code-alongs
Newsletter

Category
EN
Log in
Get Started

Home
Tutorials
Artificial Intelligence
Agent Harness Engineering Guide: Bridging the Gap Between Models and Action
Learn how to build a custom AI agent harness with Python, ReAct loops, and durable state.
Sep 6, 2026
Explore with AI
ChatGPT
Claude
Perplexity
Contents
What Is Agent Harness Engineering?
The Core Components of an AI Agent Harness
Building a Minimal Agent Harness in Python
Improving Your Agent Harness: The Ratchet in Action
Best Practices For Agent Harness Engineering
Keep AGENTS.md short and earned
Design for obsolescence
Start simple and layer in complexity
Log everything the agent does
Final Thoughts
Agent harness engineering FAQs

Imagine running the exact same large language model (LLM) twice, but giving each two completely different harnesses. One run finishes a complex refactoring task cleanly. The second run halts and fails entirely. The model never changed, but the scaffolding around the model did.

In a nutshell, agent harness engineering is the practice of building the surrounding logic, filesystem access, memory, and rules that let an LLM act reliably. 

In this agent harness engineering tutorial, I will teach you how to construct a minimal Python setup with a Reason and Act (ReAct) loop, tools, and hooks. You need Python 3, pip installed on your machine, and basic familiarity with making LLM API calls.

What Is Agent Harness Engineering?
Agent harness engineering is the practice of building the infrastructure, configurations, and execution logic that wraps around a large language model, taking it from a static LLM text generator to an autonomous AI agent

Agent harness engineering is the structural configuration that turns a static text generator into an autonomous worker. 

The core equation is simple: agent = model + harness. The harness includes system prompts, tool definitions, filesystem workspaces, orchestration logic, and observability hooks.

Addy Osmani codified this concept in his April 2026 O'Reilly piece on AI workflows. He defined the harness as every piece of code, configuration, and execution logic that isn't the model itself: your surface area as a developer, distinct from the provider's API. 

When I first started building machine learning workflows, I blamed the model every time an agent hallucinated a Python dependency. I learned the hard way that most failures are configuration problems. 

The exact same version of a model with a better harness measurably outperforms itself with a bad one.



The AI engineering ladder
We can break down AI development into distinct layers of control. 

Harness engineering sits squarely in the middle of this hierarchy.

Layer

What It Controls

Example Action

Prompt engineering

The immediate text

Tweaking instructions

Context engineering

The data fed to the model

RAG pipeline tuning

Harness engineering

The agent's physical tools

Adding a Bash tool

Loop engineering

The orchestration steps

Changing ReAct flow

Graph engineering

Multi-agent coordination

Building routing nodes

Prompt engineering dictates the immediate text instructions.
 Context engineering manages the exact database records or API schemas you feed into the prompt. 
Harness engineering dictates how the agent actually executes a pandas script or reads a local CSV. 
The ratchet: every mistake becomes a rule
The defining mindset of agent harness engineering is the ratchet effect. 

When an agent makes a mistake, you engineer a fix so it never repeats that mistake. A good harness is just compressed trial and error.

Instead of letting the agent repeat mistakes, you add a line to your AGENTS.md, write a new hook, or tighten a tool description. 

You don’t just instinctively reach for a new model; instead, you build a corpus that allows you to trace specific failures and how you’ve hardened against them.

The Core Components of an AI Agent Harness
The core components of an AI agent harness are the filesystem, tools, memory, hooks, and context management systems that let the model operate. 

These parts work together to turn isolated API calls into a continuous feedback loop. I want to give you a clear map before we start writing code.

Component

Job

Python Implementation

Filesystem

Durable state

Local workspace/ directory

Tools

Acting in the environment

Python functions for Bash

Memory

Project context

An AGENTS.md file

Hooks

Enforcement

Pre-commit validation scripts

Compaction

Context management

Summarization logic

Filesystem and Git: durable state
A model can only process information inside its limited context window. A filesystem provides a stable workspace to read data, write intermediate results, and coordinate across sessions.

Adding Git version control provides a necessary safety net. The agent can track progress, branch out for experiments with different hyperparameters, and roll back broken code automatically. 

Tools: giving the agent hands
The ReAct loop operates in a cycle of reasoning, acting via a tool call, and observing the result. Tool descriptions form the direct interface between the model and the environment. Vague descriptions produce vague behavior.

Bash serves as a great general-purpose tool. Instead of pre-building a specific Python function for every possible action, Bash lets the agent construct the exact commands it needs on the fly. You must carefully sandbox these commands to prevent system damage.

Memory: AGENTS.md and knowledge injection
Your agent needs project-specific memory to understand local conventions. An AGENTS.md file is a flat markdown document at the repository root that lands in the system prompt every turn. It defines your tech stack, formatting rules, and forbidden actions.

Keep this file under 60 lines. Treat it like a pilot's checklist rather than a comprehensive style guide. You can read a complete AGENTS.md tutorial for deeper examples. You should also consider Model Context Protocol (MCP) tools for post-cutoff knowledge.

Hooks: the enforcement layer
Hooks are small scripts that run at specific lifecycle points. 

You might run a hook before a tool call, after a file edit, or before a Git commit. Check out this guide on Claude Code Hooks for advanced hook patterns.

The main design principle for hooks is that success is silent, but failures are verbose. A passing typecheck produces zero output. 

A failure injects the exact error text back into the agent loop for self-correction.

Context compaction: fighting context rot
Context rot happens when instruction-following degrades as the context window fills up with long conversation histories. A solid AI agent scaffolding must manage this actively. Read more about the context window to understand these limits.

You can reduce context by summarizing older messages. You can offload large tool outputs to disk and keep only a short reference in the prompt. 

Finally, you can isolate token-heavy subtasks to a subagent with its own fresh context.

Building a Minimal Agent Harness in Python
Building an AI agent harness involves writing the Python orchestration code that ties the ReAct loop, tools, and hooks together. 

Be clear on the relationship before writing any code: harness.py is the agent, and you start it yourself with python harness.py like any other script. 

The model is a remote API that never sees this file; it only receives the system prompt, message history, and tool schemas that your script sends it.

Every snippet in this section is a piece of one file, harness.py, and the first 4 sections build it top to bottom. The final 2 sections (hooks and compaction) upgrade it, and because the loop executes as soon as Python reaches it, their function definitions must sit above the loop; each section tells you exactly where its code lands.

Account setup and project structure
To build this, you need a developer account with your chosen provider. Standard consumer subscriptions (like ChatGPT Plus or Claude Pro) do not grant API access.

Anthropic/OpenAI setup: Register at the provider's developer console and set up a pay-as-you-go billing profile. Generate an API key and export it to your local environment as ANTHROPIC_API_KEY (or OPENAI_API_KEY).
Local alternative: If you want to avoid API costs entirely, you can run Ollama locally. Ollama exposes a local endpoint that you can query without any API keys.
For this example, we will be using Anthropic, so make sure to install the Anthropic Python package using pip install anthropic.  

Next, create the project skeleton. Naming every file up front matters: our loop will read AGENTS.md on startup, so that file must exist before the loop ever runs.

agent-harness/
├── AGENTS.md        # Project memory (we write this first)
├── harness.py       # The ReAct loop, tools, and hooks
└── workspace/       # The only directory the agent may touch

Explain code
Powered by
The workspace/ directory is the agent's sandbox. Everything the agent reads, writes, or executes happens inside it, never in your project root.

Writing AGENTS.md and injecting it into the system prompt
We write AGENTS.md before the loop because the loop depends on it. 

Create the file in your project root and include your specific stack details and architectural boundaries:

# Project Context
Stack: Python 3.11, Pytest
Workspace: All commands run inside the workspace/ directory.

# Rules
1. Never use rm -rf. Use standard rm with specific file names.
2. Never write tests inside the main application file.
3. When you finish the task, reply with a plain-text summary and no tool call.

Explain code
Powered by
Our loop will treat "the model responded without requesting a tool" as the task-complete signal, so we tell the model explicitly how to signal completion. 

Rules that reference your own loop mechanics are the key to harness engineering. The memory file and the orchestration code are designed together.

Now start harness.py by creating this file as the system prompt and preparing the workspace:

import subprocess
from pathlib import Path

import anthropic

client = anthropic.Anthropic()

WORKSPACE = Path("workspace")
WORKSPACE.mkdir(exist_ok=True)

# Project memory: AGENTS.md lands in the system prompt on every turn
system_prompt = Path("AGENTS.md").read_text()

Explain code
Powered by
Because the SDK sends system_prompt with every API call, the rules in AGENTS.md are re-injected on every single turn. The model cannot "forget" them the way it forgets mid-conversation instructions.

Defining tools: giving the loop hands
We define 2 tools: run_bash for general-purpose execution and write_file for creating files. 

The second tool might look redundant since Bash can write files with heredocs, but a dedicated write_file gives us a clean edit event that our post-edit hook can latch onto later. 

Harness design decisions like this are always about what you want to observe and enforce.

Tool descriptions are the interface, and their quality directly controls agent behavior:

Vague: "Runs bash." The agent will use it for everything, including writing multi-line Python files through fragile heredocs with broken escaping.
Specific: "Run a bash command inside workspace/. Use it to list files, run scripts, and run tests. Do not use it to create Python files; use write_file instead." The agent routes work to the right tool without any extra prompting.
Continuing in our harness.py file, we can now define the tool schemas on the next line:

TOOLS = [
    {
        "name": "run_bash",
        "description": (
            "Run a bash command inside the workspace/ directory and return "
            "its stdout, stderr, and exit code. Use it to list files, run "
            "scripts, and run tests. Do not use it to create Python files; "
            "use write_file instead."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "command": {"type": "string", "description": "The bash command to run."}
            },
            "required": ["command"],
        },
    },
    {
        "name": "write_file",
        "description": (
            "Create or overwrite a file inside the workspace/ directory. "
            "Provide a path relative to workspace/ and the full file content."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "path": {"type": "string", "description": "Path relative to workspace/."},
                "content": {"type": "string", "description": "Full file content."},
            },
            "required": ["path", "content"],
        },
    },
]

Explain code
Powered by
This next block defines the actual Python functions that will execute these commands. 

Note the following safety features that have been built: a hard timeout so a stuck command cannot hang the harness, exit code included in every result so the agent can tell success from failure, and a path check so write_file() doesn’t escape the sandbox.

def run_bash(command: str) -> str:
    result = subprocess.run(
        command,
        shell=True,
        capture_output=True,
        text=True,
        cwd=WORKSPACE,
        timeout=60,
    )
    output = (result.stdout + result.stderr).strip()
    return f"exit code: {result.returncode}\n{output or '(no output)'}"


def write_file(path: str, content: str) -> str:
    target = (WORKSPACE / path).resolve()
    if WORKSPACE.resolve() not in target.parents:
        return "Error: path escapes the workspace/ directory."
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(content)
    return f"Wrote {len(content)} characters to {path}."


TOOL_EXECUTORS = {"run_bash": run_bash, "write_file": write_file}

Explain code
Powered by
The or '(no output)' fallback is not cosmetic. 

A command like touch data.csv succeeds silently, and returning an empty string gives the model nothing to observe. 

Always give the agent an explicit signal, even for silence.

The ReAct agent loop
The core of our harness is a standard Python for loop with an iteration cap. 

Each pass calls the API, checks whether the model requested a tool, executes every requested tool, and feeds the results back as a single message. 

This block sits at the bottom of harness.py, since it starts executing the moment Python reaches it.

	messages = [
	    {
	        "role": "user",
	        "content": "Create a fizzbuzz.py script in the workspace, "
	                   "then run it to verify the output.",
	    }
	]

	MAX_STEPS = 15

	for step in range(MAX_STEPS):
	    print(f"--- Iteration {step + 1} ---")

	    response = client.messages.create(
	        model="claude-sonnet-5",
	        max_tokens=2000,
	        system=system_prompt,
	        messages=messages,
	        tools=TOOLS,
	    )

	    # Append the model's turn to the history
	    messages.append({"role": "assistant", "content": response.content})

	    # Stop condition: the model answered without requesting a tool
	    if response.stop_reason != "tool_use":
	        final_text = "".join(b.text for b in response.content if b.type == "text")
	        print(f"Task complete: {final_text}")
	        break

	    # Execute EVERY tool call in this turn, collecting the results
	    tool_results = []
	    for block in response.content:
	        if block.type != "tool_use":
	            continue
	        print(f"Agent calling {block.name}: {block.input}")
	        output = TOOL_EXECUTORS[block.name](**block.input)
	        tool_results.append(
	            {"type": "tool_result", "tool_use_id": block.id, "content": output}
	        )

	    # All tool results for one assistant turn go back in ONE user message
	    messages.append({"role": "user", "content": tool_results})
	else:
	    print("Stopped: hit the maximum iteration cap without finishing.")

Explain code
Powered by
Two details in this loop prevent real crashes. 

First, a single model turn can contain multiple tool calls, and the Anthropic API requires all of its results to come back in one user message. 

Second, the for/else construct reports when the agent hits the iteration cap, so a stalled run fails loudly instead of ending in silence.

This explicit structure lets you see exactly where the model stops thinking, where Python takes over to run the command, and how the output feeds back into the loop.

Adding a post-edit hook
Hooks catch mistakes before they compound into larger structural issues. 

In our harness, a hook is a function that inspects a completed tool call and returns extra text to append to the tool result. 

Success returns an empty string; failure returns a verbose report.

Add this function to harness.py above the ReAct loop, next to the tool executors. The loop starts running the moment Python reaches it, so everything it calls must already be defined.

def post_edit_hook(tool_name: str, tool_input: dict) -> str:
    """Run pytest after any edit to a Python file. Silent on success."""
    edited_python = (
        tool_name == "write_file" and tool_input.get("path", "").endswith(".py")
    )
    if not edited_python:
        return ""

    tests = subprocess.run(
        ["pytest", "--tb=short", "-q"],
        capture_output=True,
        text=True,
        cwd=WORKSPACE,
        timeout=120,
    )
    # Exit code 5 means "no tests collected", which is fine for our purposes
    if tests.returncode in (0, 5):
        return ""
    return f"\n\n[HOOK] pytest failed after this edit:\n{tests.stdout}"

Explain code
Powered by
Wiring it into the loop is a one-line change inside the tool execution block:

output = TOOL_EXECUTORS[block.name](**block.input)
output += post_edit_hook(block.name, block.input)  # hooks run after every tool call

Explain code
Powered by
Without the hook, the agent writes a broken file, sees Wrote 412 characters to fizzbuzz.py, and confidently moves on. 

With the hook, the same tool result carries the exact pytest traceback. On the next iteration, the agent reads the error and fixes the bug itself, with no extra prompting.

Basic context compaction
To fight context rot, monitor the length of your messages list and summarize the oldest turns when it grows too long. 

There is one trap: you cannot cut the history at an arbitrary point, because an assistant tool_use block and its paired tool_result message must stay together. Splitting a pair produces an immediate API error.

Our compaction function moves the cut point forward until it lands on a safe boundary. Build this above harness.py:

COMPACTION_THRESHOLD = 20
KEEP_RECENT = 6


def is_tool_result(message: dict) -> bool:
    return (
        message["role"] == "user"
        and isinstance(message["content"], list)
        and any(
            isinstance(b, dict) and b.get("type") == "tool_result"
            for b in message["content"]
        )
    )


def compact(messages: list) -> list:
    if len(messages) <= COMPACTION_THRESHOLD:
        return messages

    # Never orphan a tool_result from its tool_use: slide the cut forward
    cut = len(messages) - KEEP_RECENT
    while cut < len(messages) and is_tool_result(messages[cut]):
        cut += 1

    old, recent = messages[1:cut], messages[cut:]
    transcript = "\n".join(f"{m['role']}: {str(m['content'])[:500]}" for m in old)

    summary = client.messages.create(
        model="claude-haiku-4-5",
        max_tokens=500,
        messages=[{
            "role": "user",
            "content": "Summarize this agent transcript. Preserve the task, "
                       "decisions made, files created, and any unresolved "
                       f"errors:\n\n{transcript}",
        }],
    )

    return [
        messages[0],  # always keep the original task verbatim
        {
            "role": "user",
            "content": f"[Earlier progress, summarized by the harness]\n"
                       f"{summary.content[0].text}",
        },
        *recent,
    ]

Explain code
Powered by
Add one line at the top of the ReAct loop, before the API call:

messages = compact(messages)

Explain code
Powered by
We use a smaller, cheaper model for the summary because compaction runs often and needs speed. 

We also keep the original task message verbatim rather than trusting the summary to preserve it.

The harness is now complete. 

Before moving on, check that your harness.py reads in this order from top to bottom:

Imports, client, WORKSPACE, and system_prompt
The TOOLS schema list
The executors: run_bash(), write_file(), and TOOL_EXECUTORS
The hook: post_edit_hook()
The compaction code: COMPACTION_THRESHOLD, KEEP_RECENT, is_tool_result(), and compact()
The ReAct loop, always last
To give you a sense of what the final API loop should look like since we’ve added the hook and compaction sections, here is the finished loop in full:

messages = [
    {
        "role": "user",
        "content": "Create a fizzbuzz.py script in the workspace, "
                   "then run it to verify the output.",
    }
]

MAX_STEPS = 15

for step in range(MAX_STEPS):
    print(f"--- Iteration {step + 1} ---")

    # Compaction: summarize old turns before they rot the context
    messages = compact(messages)

    # The API call: model, memory, history, and tools travel together
    response = client.messages.create(
        model="claude-sonnet-5",
        max_tokens=2000,
        system=system_prompt,   # AGENTS.md text, re-injected every turn
        messages=messages,      # the full (possibly compacted) history
        tools=TOOLS,            # the schemas from the tools section
    )

    # Append the model's turn to the history
    messages.append({"role": "assistant", "content": response.content})

    # Stop condition: the model answered without requesting a tool
    if response.stop_reason != "tool_use":
        final_text = "".join(b.text for b in response.content if b.type == "text")
        print(f"Task complete: {final_text}")
        break

    # Execute EVERY tool call in this turn, collecting the results
    tool_results = []
    for block in response.content:
        if block.type != "tool_use":
            continue
        print(f"Agent calling {block.name}: {block.input}")
        output = TOOL_EXECUTORS[block.name](**block.input)
        output += post_edit_hook(block.name, block.input)  # hooks run after every tool call
        tool_results.append(
            {"type": "tool_result", "tool_use_id": block.id, "content": output}
        )

    # All tool results for one assistant turn go back in ONE user message
    messages.append({"role": "user", "content": tool_results})
else:
    print("Stopped: hit the maximum iteration cap without finishing.")

Explain code
Powered by
Now run the agent from the project root python harness.py.

The script sends the task from the messages list to the API. 

The harness does the work and you should see each iteration print in your terminal:

--- Iteration 1 ---
Agent calling write_file: {'path': 'fizzbuzz.py', 'content': 'def fizz(n):...'}
--- Iteration 2 ---
Agent calling run_bash: {'command': 'python fizzbuzz.py'}
--- Iteration 3 ---
Task complete: fizzbuzz.py is written and prints the correct sequence.

Explain code
Powered by
The program exits when the model answers without a tool call, or when the 15-iteration cap trips. 

To give the agent a different task, change the content string in the initial messages list; a production harness would read it from input() or a command-line argument instead.

Improving Your Agent Harness: The Ratchet in Action
The ratchet is the continuous process of diagnosing agent failures and updating your harness to prevent them. 

A harness improves strictly through exposure to real-world edge cases.

Let us walk through a complete failure and fix cycle based on a real route optimization project. 

Imagine your agent keeps importing a deprecated internal routing library called legacy_route_math instead of the updated version. 

The agent writes the script, the tests fail, and it gets stuck in a loop trying to fix the syntax instead of changing the library.

The diagnosis here is straightforward. 

The agent simply does not know the library is deprecated. This is a missing rule, not a failure of the underlying neural network.

Fix 1 updates the memory layer, add this one rule to AGENTS.md:

# Rules
1. Never use rm -rf. Use standard rm with specific file names.
2. Never write tests inside the main application file.
3. When you finish the task, reply with a plain-text summary and no tool call.
4. Do not import legacy_route_math; it is deprecated. Use routes_v2 instead.

Explain code
Powered by
Fix 2 adds a permanent enforcement hook. 

Rules are advice to the agent, hooks are commands. This fix is a few lines and can be added next to post_edit_hook(), as long as it is before the ReAct loop.

def deprecated_import_hook(tool_name: str, tool_input: dict) -> str:
    if tool_name != "write_file":
        return ""
    if "import legacy_route_math" in tool_input.get("content", ""):
        return (
            "\n\n[HOOK] Blocked pattern: legacy_route_math is deprecated. "
            "Rewrite this file using routes_v2 instead."
        )
    return ""

Explain code
Powered by
Register it next to the pytest hook in the tool execution block:

output += post_edit_hook(block.name, block.input)
output += deprecated_import_hook(block.name, block.input)

Explain code
Powered by
Here is what self-correction looks like in the transcript after both fixes land. 

The agent writes the file, the hook fires, and the very next turn fixes the import without a human in the loop:

--- Iteration 3 ---
Agent calling write_file: {'path': 'optimizer.py', ...}
  [HOOK] Blocked pattern: legacy_route_math is deprecated...
--- Iteration 4 ---
Agent calling write_file: {'path': 'optimizer.py', ...}   # now imports routes_v2
--- Iteration 5 ---
Task complete: Rewrote optimizer.py using routes_v2 and verified the tests pass.

Explain code
Powered by
This is important because it connects back to the context rot. Very long sessions with degraded context will eventually ignore memory rules. 

The AGENTS.md rule prevents the mistake most of the time, and the hook guarantees that when the rule slips, the mistake does not cause any damage. 

Every failure you diagnose should make you ask 2 questions: what rule was missing, and what check would have caught it anyway?

Best Practices For Agent Harness Engineering
Best practices for agent harness engineering focus on keeping configurations lean and designing for future model upgrades. 

The goal is to build a scaffolding that supports the model without overwhelming it. 

I have learned a few hard lessons while building various agent skills and architectures.

Keep AGENTS.md short and earned
Target a maximum of 60 lines for your context file. 

Every single rule must trace back to a real, documented failure you experienced. If you can’t recall the incident for the rule, then it is worth deleting.

This discipline matters because AGENTS.md is paid for on every turn. 

A 300-line style guide costs you tokens on every API call and dilutes the rules that matter, since models follow 10 sharp rules far better than 80 vague ones. 

Adding a datestamp can even help with the next practice I recommend.

Design for obsolescence
Harnesses need constant rearchitecting as base models improve their native capabilities. 

Build your components so you can strip them away easily.

The hook pattern in this tutorial is deliberately modular for this reason. 

Each hook is a separate function that is then added in as a single line. If you deprecate the hook, you then delete one line in the loop. 

Nothing else in the loop changes. 

Compare that to validation logic woven directly into your ReAct loop, where removing a stale check means re-testing the whole orchestration path.

What feels like a necessary crutch today will become unnecessary overhead next quarter. 

When a new model releases, re-run your old failure cases with each hook disabled one at a time, and treat any hook that no longer catches anything as a candidate for deletion. 

Check out Claude Code Best Practices for more architecture tips.

Start simple and layer in complexity
A bare ReAct loop with a filesystem and one Bash tool is already highly practical. 

Resist the urge to pre-emptively build a complex graph system using heavy frameworks. The ratchet only works in one direction, from observed failure to targeted fix. Speculative fixes invert it.

Add custom hooks only after you have seen the exact failure that justifies them. For more on structuring basic systems, check out this guide on LLM agents.

Log everything the agent does
You cannot ratchet what you cannot see. 

Our loop already prints each tool call, and that is the minimum viable observability: when a run fails, the printed transcript is your diagnosis material.

As your harness matures, write each session's full message history to a timestamped JSON file at the end of the run. 

Failed transcripts become your regression suite; after every harness change, replay the old failing tasks and confirm the fix still holds. 

This is the harness engineer's equivalent of a test suite, and it separates a harness that improves from one that merely changes.

Final Thoughts
Agent harness engineering is the practical reality of making AI models do useful work. 

The gap between what today's models can theoretically do and what you actually see them doing in production is largely a harness gap.

This discipline is not about learning a specific framework. 

The right AI agent harness for your codebase is shaped entirely by your unique failure history, built incrementally through the ratchet method.

Ready to put these concepts into practice? 

Check out DataCamp's AI Agent Fundamentals skills track to continue building production-ready systems. You can also explore the Claude Agent SDK Tutorial for more hands-on code examples. 

You might also want to check out the AI for Software Engineering skills track.

Agent harness engineering FAQs
What is the difference between a model and an agent harness?
⌄
A model generates text based on prompt inputs. An agent harness is the surrounding infrastructure that gives the model tools, memory, and rules to execute tasks in an environment.

Why should I use an AGENTS.md file?
⌄
What is the ReAct loop?
⌄
How do hooks prevent agent failures?
⌄
What is context rot in AI agents?
⌄
Tim Lu
Author

Tim Lu

LinkedIn
I am a data scientist with experience in spatial analysis, machine learning, and data pipelines. I have worked with GCP, Hadoop, Hive, Snowflake, Airflow, and other data science/engineering processes.

Topics
Artificial Intelligence
Large Language Models
AI Agents
Tim Lu
Tim Lu

Data scientist with a passion for sharing industry knowledge.

Topics
Artificial Intelligence
Large Language Models
AI Agents

What Is an Agent Harness? How AI Agents Get Tools, Memory, and Control
LangGraph Agents Hands-On Tutorial
LangGraph Agents Hands-On Tutorial

Building LangChain Agents to Automate Tasks in Python
DeepSeek Harness Tutorial: Getting Started with the Most Popular Open-Source AI Agent
DeepSeek Harness Tutorial: Getting Started with the Most Popular Open-Source AI Agent
Top DataCamp Courses

Course

Developing LLM Applications with LangChain
3 hr
53.3K
Discover how to build AI-powered applications using LLMs, prompts, chains, and agents in LangChain.

See Details →
Start Course
Course

Building Scalable Agentic Systems
1 hr 30 min
23.8K
Discover what it takes to scale AI agents, with a little help from frameworks like MCP and A2A.

See Details →
Start Course
Course

Designing Agentic Systems with LangChain
3 hr
15.3K
Get to grips with the foundational components of LangChain agents and build custom chat agents.

See Details →
Start Course
See More →
Related

blog

What Is an Agent Harness? How AI Agents Get Tools, Memory, and Control
Learn what an agent harness is, why AI agents need one, how it differs from frameworks and runtimes, and which tools developers can use to build harness-like systems.
Khalid Abdelaty
Khalid Abdelaty
• 11 min
LangGraph Agents Hands-On Tutorial
Tutorial

LangGraph Agents Hands-On Tutorial
Master LangGraph fundamentals — state, nodes, edges, memory — and build scalable AI agents with ReAct patterns, custom tools, and persistent state management.
Vaibhav Mehra
Vaibhav Mehra

Tutorial

Building LangChain Agents to Automate Tasks in Python
A comprehensive tutorial on building multi-tool LangChain agents to automate tasks in Python using LLMs and chat models using OpenAI.
Bexruz (Bex) Tuychiev
Bexruz (Bex) Tuychiev
• 14 min
DeepSeek Harness Tutorial: Getting Started with the Most Popular Open-Source AI Agent
Tutorial

DeepSeek Harness Tutorial: Getting Started with the Most Popular Open-Source AI Agent
Learn how to set up and test DeepSeek Harness, an open-source AI coding agent with plugin support, web search, vision, DeepSeek models, Gemini, ModLens, third-party models, and agentic workflows.
Abid Ali Awan
Abid Ali Awan
• 10 min

Tutorial

OpenAI Agents SDK Tutorial: Building AI Systems That Take Action
Learn how to build intelligent AI applications with OpenAI's Agents SDK. This comprehensive guide covers creating agents, implementing tools, structured outputs, and coordinating multiple agents.
Bexruz (Bex) Tuychiev
Bexruz (Bex) Tuychiev
• 12 min

code-along

Context Engineering for AI Agents
Nyah Macklin, Senior Developer Advocate for AI at Neo4j, will show you how to engineer context effectively for AI applications.
Nyah Macklin
Nyah Macklin
See More →
Company

About
Press
Careers
Affiliates
Partnerships
Help Center
Contact Us
Plans

Pricing
For Students
Discounts & Promos
Expense DataCamp
Learner Stories
For Universities
DataCamp Donates
For Business

Data & AI Skills
Pricing
Teams Plans
Data & AI Unlimited plan
Customer Stories
Learn

Career Tracks
Skill Tracks
Courses
Certifications
Projects
Assessments
Career in AI & Data
DataLab
Topics

Artificial Intelligence Courses
Software Development Courses
Data Visualization Courses
Data Manipulation Courses
Data Engineering Courses
Data Analysis Courses
Machine Learning Courses
Data Preparation Courses
Reporting Courses
Cloud Courses
Probability & Statistics Courses
Applied Finance Courses
Popular Courses

Introduction to Python
Introduction to SQL
Introduction to R
Introduction to Power BI
Introduction to Excel
Working with the OpenAI API
Introduction to AI for Work
Certifications

AI Fundamentals Certification
Data Analyst Certification
Data Scientist Certification
Data Engineer Certification
AI Engineer Certification
SQL Associate Certification
Power BI (PL-300) Certification
Azure (AZ-900) Certification
AWS Cloud Practitioner Certification
Technologies

Python Courses
SQL Courses
Power BI Courses
Claude Courses
Excel Courses
ChatGPT & OpenAI Courses
Microsoft Copilot Courses
Azure Courses
AWS Courses
R Courses
Tableau Courses
Databricks Courses
Spark Courses
dbt Courses
Google Cloud Courses
Java Courses
Alteryx Courses
Snowflake Courses
Get the mobile app

Download on the App Store
Get it on Google Play
Privacy Policy
Cookie Notice
Do Not Sell My Personal Information
Accessibility
Security
Terms of Use
© 2026 DataCamp, Inc. All Rights Reserved.

"""The production loop: the minimal loop plus every guard rail it was missing.

Per step:

    build context (compact if over budget)
      -> call model (retry transient failures)
      -> parse errors?        feed them back, count a protocol error
      -> no tool calls?       done
      -> for each call:  validate -> permission check -> execute in sandbox
                         -> truncate the observation -> log -> append to history

Every arrow writes an event, so the JSONL log is a complete record of the run.
"""

from __future__ import annotations

import time
from dataclasses import dataclass, field
from pathlib import Path

from .compaction import Summarizer, extractive_summary, plan_compaction
from .context import AgentState, Context, ContextBuilder, repo_section
from .events import EventLog
from .fs_tools import FileTracker
from .git_tools import create_checkpoint, is_repo
from .messages import Message, ModelResponse, ToolCall
from .models.base import ModelClient, ModelError, TransientModelError
from .parsing import format_call_errors
from .permissions import PermissionPolicy, Risk
from .planning import Plan
from .sandbox import LocalSandbox, Sandbox
from .tools import ToolContext, ToolOutput, ToolRegistry
from .tracing import Tracer
from .truncation import truncate_output


@dataclass
class AgentConfig:
    max_steps: int = 30
    max_protocol_errors: int = 4      # consecutive malformed or invalid calls before giving up
    model_retries: int = 3
    retry_backoff_s: float = 0.5
    context_budget: int = 16_000      # estimated tokens; compaction runs above this
    keep_recent_turns: int = 4        # turns kept verbatim when compacting (fewer if needed)
    compact_to: float = 0.7           # after compaction, aim for this fraction of the budget
    max_observation_lines: int = 150
    checkpoint_on_start: bool = True


@dataclass
class AgentResult:
    status: str                       # "done" | "max_steps" | "protocol_errors" | "model_error"
    final_text: str
    steps: int
    trace: dict = field(default_factory=dict)


class Agent:
    def __init__(self, model: ModelClient, tools: ToolRegistry, workspace: str | Path, *,
                 sandbox: Sandbox | None = None, policy: PermissionPolicy | None = None,
                 log: EventLog | None = None, context: ContextBuilder | None = None,
                 tracer: Tracer | None = None, config: AgentConfig | None = None,
                 summarizer: Summarizer = extractive_summary):
        self.model = model
        self.tools = tools
        self.workspace = Path(workspace).resolve()
        self.sandbox = sandbox or LocalSandbox(self.workspace)
        self.policy = policy or PermissionPolicy()
        self.log = log or EventLog()
        self.builder = context or ContextBuilder(sections={"repo": repo_section()})
        self.tracer = tracer or Tracer()
        self.config = config or AgentConfig()
        self.summarizer = summarizer
        self.ctx = ToolContext(self.workspace, self.sandbox, FileTracker(), Plan())
        self.history: list[tuple[int, Message]] = []   # (seq of the event that produced it, message)
        self.state = AgentState("", self.workspace, plan=self.ctx.plan)

    # ------------------------------------------------------------ the loop

    def run(self, task: str) -> AgentResult:
        self.state.task = task
        self._append_message(self.log.append("UserMessage", 0, content=task).seq, Message("user", task))
        if self.config.checkpoint_on_start and is_repo(self.workspace):
            sha = create_checkpoint(self.workspace, "start of run")
            self.log.append("Checkpoint", 0, sha=sha, label="start of run")

        protocol_errors = 0
        for step in range(1, self.config.max_steps + 1):
            self.state.step = step
            context = self._build_context(step)
            try:
                response = self._call_model(context, step)
            except ModelError as e:
                self.log.append("Error", step, kind="model", message=str(e))
                return self._finish("model_error", str(e), step)
            ev = self.log.append("ModelResponse", step, text=response.text,
                                 tool_calls=[{"id": c.id, "name": c.name, "arguments": c.arguments}
                                             for c in response.tool_calls],
                                 parse_errors=response.parse_errors,
                                 usage={"prompt": response.usage.prompt_tokens,
                                        "completion": response.usage.completion_tokens},
                                 context=context.breakdown)
            self._append_message(ev.seq, response.to_message())

            if response.final:
                self.log.append("Final", step, text=response.text)
                return self._finish("done", response.text, step)

            step_had_protocol_error = bool(response.parse_errors)
            for call in response.tool_calls:
                step_had_protocol_error |= self._run_tool(call, step)
            if response.parse_errors:
                feedback = format_call_errors(None, response.parse_errors)
                ev = self.log.append("UserMessage", step, content=feedback, kind="feedback")
                self._append_message(ev.seq, Message("user", feedback))

            protocol_errors = protocol_errors + 1 if step_had_protocol_error else 0
            if protocol_errors >= self.config.max_protocol_errors:
                return self._finish("protocol_errors", "too many malformed tool calls in a row", step)
        return self._finish("max_steps", "step budget exhausted", self.config.max_steps)

    # ------------------------------------------------------------ pieces

    def _build_context(self, step: int) -> Context:
        messages = [m for _, m in self.history]
        context = self.builder.build(self.state, messages, self.tools.schemas())
        if context.tokens <= self.config.context_budget:
            return context
        # Compact down to a target well under the budget, not just under it; otherwise
        # every following turn crosses the line again and pays for another compaction.
        target = int(self.config.context_budget * self.config.compact_to)
        plan = after = None
        for keep in range(self.config.keep_recent_turns, 0, -1):
            plan = plan_compaction(messages, keep, self.summarizer)
            if plan is None:
                continue
            summary_msg = Message("user", plan.summary)
            after = self.builder.build(self.state, [summary_msg] + messages[plan.cut:], self.tools.schemas())
            if after.tokens <= target:
                break
        if plan is None or after is None:
            return context  # nothing old enough to drop; the model sees an over-budget context
        kept_from = self.history[plan.cut][0]
        ev = self.log.append("Compaction", step, summary=plan.summary, kept_from_seq=kept_from,
                             dropped_messages=plan.dropped, tokens_before=context.tokens,
                             tokens_after=after.tokens)
        self.history = [(ev.seq, summary_msg)] + self.history[plan.cut:]
        return after

    def _call_model(self, context: Context, step: int) -> ModelResponse:
        with self.tracer.span("model", self.model.name, step) as span:
            for attempt in range(self.config.model_retries + 1):
                try:
                    response = self.model.complete(context.messages, context.tools)
                    break
                except TransientModelError as e:
                    if attempt == self.config.model_retries:
                        raise
                    span.retries += 1
                    self.log.append("Error", step, kind="transient", message=str(e), attempt=attempt + 1)
                    time.sleep(self.config.retry_backoff_s * 2 ** attempt)
            span.prompt_tokens = response.usage.prompt_tokens
            span.completion_tokens = response.usage.completion_tokens
        return response

    def _run_tool(self, call: ToolCall, step: int) -> bool:
        """Validate, authorise, execute and record one call. Returns True on a protocol error."""
        self.log.append("ToolCall", step, id=call.id, name=call.name, arguments=call.arguments)
        errors = self.tools.validate(call)
        if errors:
            out = ToolOutput(format_call_errors(call, errors), is_error=True)
        else:
            risk = self.tools[call.name].risk_for(call.arguments)
            decision = self.policy.check(call.name, call.arguments, risk)
            if risk > Risk.READ or not decision.allowed:
                self.log.append("Approval", step, id=call.id, name=call.name, risk=risk.name,
                                allowed=decision.allowed, asked=decision.asked, reason=decision.reason)
            if not decision.allowed:
                out = ToolOutput(f"Permission denied for {call.name} ({risk.name}): {decision.reason}. "
                                 "Choose a different approach.", is_error=True)
            else:
                with self.tracer.span("tool", call.name, step) as span:
                    out = self.tools.execute(call, self.ctx)
                    span.ok = not out.is_error
        content = self._observe(out.content)
        result = self.log.append("ToolResult", step, id=call.id, name=call.name, content=content,
                                 is_error=out.is_error)
        if out.kind == "patch":
            self.log.append("Patch", step, id=call.id, **out.data)
        elif out.kind == "test":
            d = out.data
            self.log.append("TestResult", step, id=call.id, check=d["check"], status=d["status"],
                            passed=d["passed"], failed=d["failed"], errors=d["errors"])
        self._append_message(result.seq, Message("tool", content, tool_call_id=call.id, name=call.name))
        return bool(errors)

    def _observe(self, text: str) -> str:
        """Last line of defence: no single observation may exceed the line budget."""
        return truncate_output(text, max_lines=self.config.max_observation_lines).text

    def _append_message(self, seq: int, msg: Message) -> None:
        # Each message remembers the event that produced it, so a compaction recorded
        # as "keep everything from seq N" replays to exactly this history.
        self.history.append((seq, msg))

    def _finish(self, status: str, text: str, steps: int) -> AgentResult:
        return AgentResult(status, text, steps, self.tracer.summary())"""Context compaction: when the history outgrows its budget, summarise the old turns.

Rules, in order of priority:

1. Task state is never in the history (the context builder re-renders the task and
   the plan every turn), so compaction cannot lose it.
2. Important failures from the dropped turns are kept verbatim (first lines only):
   a failing assertion is the most expensive fact to rediscover.
3. Older turns become one line each: which tool, which arguments, what happened.
4. The most recent turns are kept whole, and a cut never separates a tool call
   from its result.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Callable

from .messages import Message

Summarizer = Callable[[list[Message]], str]
SUMMARY_HEADER = "[Summary of earlier turns, compacted by the harness]"


@dataclass
class CompactionResult:
    cut: int                 # index into the history: messages[cut:] are kept whole
    summary: str
    dropped: int


def turn_starts(history: list[Message]) -> list[int]:
    """Indices of assistant messages: the only safe places to cut."""
    return [i for i, m in enumerate(history) if m.role == "assistant"]


def _short_args(args: dict, width: int = 60) -> str:
    text = ", ".join(f"{k}={v!r}" for k, v in args.items())
    return text if len(text) <= width else text[: width - 3] + "..."


def _is_failure(text: str) -> bool:
    return text.startswith(("Error", "Permission denied", "Tool call")) or "FAIL" in text[:200]


def _split_summary(text: str) -> tuple[list[str], list[str], list[str]]:
    """Undo `extractive_summary` so a second compaction extends the first instead of nesting it."""
    lines, touched, failures, in_failures = [], [], [], False
    for line in text.splitlines()[1:]:
        if line.startswith("Files edited so far: "):
            touched += line.removeprefix("Files edited so far: ").split(", ")
        elif line == "Important failures (verbatim):":
            in_failures = True
        elif in_failures:
            failures.append(line[2:])
        else:
            lines.append(line)
    return lines, touched, failures


def extractive_summary(messages: list[Message], max_failure_lines: int = 24) -> str:
    """A deterministic summary: one line per tool call, plus verbatim failure heads."""
    results = {m.tool_call_id: m for m in messages if m.role == "tool"}
    lines: list[str] = []
    touched: list[str] = []
    failures: list[str] = []
    for m in messages:
        if m.role == "user" and m.content.startswith(SUMMARY_HEADER):
            old_lines, old_touched, old_failures = _split_summary(m.content)
            lines, touched, failures = lines + old_lines, touched + old_touched, failures + old_failures
        elif m.role == "user" and m.content:
            lines.append(f"- user: {m.content.splitlines()[0][:100]}")
        for c in m.tool_calls:
            r = results.get(c.id)
            head = r.content.strip().splitlines()[0][:100] if r and r.content.strip() else "(no result)"
            lines.append(f"- {c.name}({_short_args(c.arguments)}) -> {head}")
            if c.name in ("edit_file", "write_file", "apply_patch") and "path" in c.arguments:
                touched.append(c.arguments["path"])
            if r is not None and _is_failure(r.content):
                failures += r.content.strip().splitlines()[:6]
    out = [SUMMARY_HEADER] + lines
    if touched:
        out.append("Files edited so far: " + ", ".join(dict.fromkeys(touched)))
    if failures:
        # Most recent failures matter most, so a long list keeps its tail.
        out.append("Important failures (verbatim):")
        out += [f"  {line}" for line in failures[-max_failure_lines:]]
    return "\n".join(out)


def plan_compaction(history: list[Message], keep_recent_turns: int = 4,
                    summarizer: Summarizer = extractive_summary) -> CompactionResult | None:
    """Choose a cut that keeps the last `keep_recent_turns` turns, and summarise the rest."""
    starts = turn_starts(history)
    if len(starts) <= keep_recent_turns:
        return None  # nothing old enough to drop
    cut = starts[-keep_recent_turns]
    old = history[:cut]
    return CompactionResult(cut, summarizer(old), dropped=len(old))"""The context builder: what the model sees on each turn, assembled from parts.

    context = instructions + repo state + tools + task state + history

Each part is a named section with its own token count, so the trace can show where
the window goes. Sections are plain callables: adding memory (tutorial C11) means
appending one more section, not editing the loop.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Callable

from .messages import Message, dumps
from .planning import Plan
from .tokens import count_message_tokens, count_tokens

DEFAULT_INSTRUCTIONS = """You are a coding agent working inside a repository.
Work in small, verified steps: inspect, reproduce, fix, verify.
Call tools with <tool_call>{"name": ..., "arguments": {...}}</tool_call>.
Read a file before editing it. Prefer edit_file for small changes.
Run the tests after every edit. When the task is done, reply without a tool call
and summarise what you changed."""


@dataclass
class AgentState:
    """Everything the loop knows besides the history. Rendered fresh every turn."""

    task: str
    workspace: Path
    plan: Plan = field(default_factory=Plan)
    step: int = 0
    notes: dict[str, str] = field(default_factory=dict)  # free-form extension slot


Section = Callable[[AgentState], str | None]


def task_section(state: AgentState) -> str:
    return f"## Task\n{state.task}\n\n## Plan\n{state.plan.render()}\n\n## Step\n{state.step}"


@dataclass
class Context:
    messages: list[dict]
    tools: list[dict]
    breakdown: dict[str, int]       # section name -> estimated tokens

    @property
    def tokens(self) -> int:
        return sum(self.breakdown.values())


@dataclass
class ContextBuilder:
    instructions: str = DEFAULT_INSTRUCTIONS
    sections: dict[str, Section] = field(default_factory=dict)   # e.g. {"repo": repo_section}

    def add_section(self, name: str, fn: Section) -> None:
        self.sections[name] = fn

    def build(self, state: AgentState, history: list[Message], tools: list[dict]) -> Context:
        parts: dict[str, str] = {"instructions": self.instructions}
        for name, fn in self.sections.items():
            text = fn(state)
            if text:
                parts[name] = text
        parts["task"] = task_section(state)  # last in the system message: closest to the history
        system = "\n\n".join(parts.values())
        history_dicts = [m.to_dict() for m in history]
        breakdown = {name: count_tokens(text) for name, text in parts.items()}
        breakdown["tools"] = count_tokens(dumps(tools))
        breakdown["history"] = count_message_tokens(history_dicts)
        return Context([{"role": "system", "content": system}] + history_dicts, tools, breakdown)


def repo_section(max_tokens: int = 600) -> Section:
    """git status plus a budgeted repo map, computed once per run and cached."""
    from .git_tools import git, is_repo
    from .repomap import build_repo_map

    cache: dict[str, str] = {}

    def section(state: AgentState) -> str:
        if "map" not in cache:
            cache["map"] = build_repo_map(state.workspace, max_tokens, focus=state.task)
        status = git(state.workspace, "status", "--short").strip() if is_repo(state.workspace) else ""
        return f"## Repository map\n{cache['map']}\n\n## Git status\n{status or 'clean'}"
    return section"""Edit formats and a patch applier that fails loudly instead of corrupting files.

Four ways a model can express an edit:

  whole file      write the full new content          simple, expensive, silently drops code
  search/replace  quote the old block, give the new   cheap, needs a unique quote
  strict diff     unified diff, line numbers exact    stricter than `git apply`, which searches for an offset
  anchored diff   unified diff, numbers are hints     context lines locate the hunk

The applier tries an exact match first, then a whitespace-tolerant one, and when it
still fails it shows the model the closest region of the file so the retry is informed.
"""

from __future__ import annotations

import difflib
import re
from dataclasses import dataclass, field

from .fs_tools import resolve
from .permissions import Risk
from .tools import ToolContext, ToolError, ToolOutput, tool


class EditError(ToolError):
    """An edit that could not be applied. The message is written for the model."""


def make_diff(old: str, new: str, path: str) -> str:
    return "".join(difflib.unified_diff(old.splitlines(True), new.splitlines(True),
                                        f"a/{path}", f"b/{path}", n=3))


# ---------------------------------------------------------------- block matching

def _norm(line: str, level: int) -> str:
    """level 0: exact. level 1: ignore trailing spaces. level 2: ignore indentation too."""
    return line if level == 0 else line.rstrip() if level == 1 else line.strip()


def find_block(lines: list[str], block: list[str], level: int) -> list[int]:
    """All start indices where `block` occurs in `lines` under normalisation `level`."""
    if not block:
        return []
    target = [_norm(b, level) for b in block]
    first = target[0]
    hits = [i for i in range(len(lines) - len(block) + 1)
            if _norm(lines[i], level) == first
            and all(_norm(lines[i + k], level) == target[k] for k in range(1, len(block)))]
    if level == 2:  # only a uniform shift is safe to repair; flattened structure is refused
        hits = [i for i in hits if _uniform_shift(block, lines[i:i + len(block)])]
    return hits


def _uniform_shift(block: list[str], matched: list[str]) -> bool:
    """True if every line of `block` is indented differently from the file by the same amount."""
    return len({len(_indent(m)) - len(_indent(b)) for b, m in zip(block, matched) if b.strip()}) <= 1


def _indent(line: str) -> str:
    return line[: len(line) - len(line.lstrip())]


def reindent(new: list[str], old_block: list[str], matched: list[str]) -> list[str]:
    """Shift all of `new` by the indentation difference between what the model quoted and the file."""
    src = next((_indent(x) for x in old_block if x.strip()), "")
    dst = next((_indent(x) for x in matched if x.strip()), "")
    if src == dst:
        return new
    out = []
    for line in new:
        if not line.strip():
            out.append("")  # a blank line keeps no stray whitespace
        elif line.startswith(src):
            out.append(dst + line[len(src):])
        else:  # shallower than the quote's first line: it moves by the same amount
            width = len(_indent(line)) + len(dst) - len(src)
            if width < 0:
                raise EditError(f"cannot shift this line left by {len(src) - len(dst)} columns: {line!r}")
            out.append(dst[:width] + line.lstrip())
    return out


def closest_region(lines: list[str], block: list[str]) -> str:
    """The window of the file most similar to `block`, with line numbers, for the error message."""
    if not lines or not block:
        return ""
    n = len(block)
    want = "\n".join(b.strip() for b in block)
    best, best_i = 0.0, 0
    for i in range(max(1, len(lines) - n + 1)):
        got = "\n".join(x.strip() for x in lines[i:i + n])
        r = difflib.SequenceMatcher(None, want, got).ratio()
        if r > best:
            best, best_i = r, i
    region = lines[best_i:best_i + n]
    numbered = "\n".join(f"{best_i + 1 + k:>5} | {x}" for k, x in enumerate(region))
    return f"closest match ({best:.0%} similar) at lines {best_i + 1}-{best_i + n}:\n{numbered}"


@dataclass
class Applied:
    text: str
    strategy: str          # "exact" | "trailing-whitespace" | "indentation" | "line-number"
    hunks: int = 1


def _splice(lines: list[str], i: int, n: int, new: list[str]) -> list[str]:
    return lines[:i] + new + lines[i + n:]


def _join(lines: list[str], had_newline: bool) -> str:
    return "\n".join(lines) + ("\n" if had_newline and lines else "")


# ---------------------------------------------------------------- search / replace

LEVEL_NAMES = ["exact", "trailing-whitespace", "indentation"]


def apply_search_replace(text: str, search: str, replace: str, replace_all: bool = False) -> Applied:
    """Replace the unique occurrence of `search` with `replace`."""
    lines = text.splitlines()
    old, new = search.splitlines(), replace.splitlines()
    if not old:
        raise EditError("search text is empty; quote the lines you want to replace")
    for level in range(3):
        hits = find_block(lines, old, level)
        if not hits:
            continue
        if len(hits) > 1 and not replace_all:
            where = ", ".join(str(h + 1) for h in hits)
            raise EditError(f"search text matches {len(hits)} places (lines {where}); "
                            "add surrounding lines to make it unique, or set replace_all")
        for i in reversed(hits):  # back to front so earlier indices stay valid
            block = new if level < 2 else reindent(new, old, lines[i:i + len(old)])
            lines = _splice(lines, i, len(old), block)
        return Applied(_join(lines, text.endswith("\n")), LEVEL_NAMES[level], len(hits))
    raise EditError("search text not found in file.\n" + closest_region(lines, old))


# ---------------------------------------------------------------- unified diff

HUNK_RE = re.compile(r"^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@")


@dataclass
class Hunk:
    old_start: int                      # 1-based line number the diff claims
    old: list[str] = field(default_factory=list)   # context + removed lines
    new: list[str] = field(default_factory=list)   # context + added lines


@dataclass
class FilePatch:
    path: str
    hunks: list[Hunk]
    is_new: bool = False


def _strip_prefix(path: str) -> str:
    path = path.split("\t")[0].strip()
    return path[2:] if path[:2] in ("a/", "b/") else path


def parse_unified_diff(diff: str) -> list[FilePatch]:
    """Parse one or more file sections of a unified diff."""
    patches: list[FilePatch] = []
    cur: FilePatch | None = None
    hunk: Hunk | None = None
    lines = diff.splitlines()
    i = 0
    while i < len(lines):
        line = lines[i]
        if line.startswith("--- ") and i + 1 < len(lines) and lines[i + 1].startswith("+++ "):
            old_path, new_path = line[4:], lines[i + 1][4:]
            is_new = old_path.strip() == "/dev/null"
            cur = FilePatch(_strip_prefix(new_path), [], is_new)
            patches.append(cur)
            hunk = None
            i += 2
            continue
        m = HUNK_RE.match(line)
        if m:
            if cur is None:
                raise EditError("hunk header before any ---/+++ file header")
            hunk = Hunk(int(m.group(1)))
            cur.hunks.append(hunk)
        elif hunk is not None and line[:1] in (" ", "-", "+"):
            body = line[1:]
            if line[0] != "+":
                hunk.old.append(body)
            if line[0] != "-":
                hunk.new.append(body)
        elif hunk is not None and line == "":
            hunk.old.append("")   # editors strip the single space of blank context lines
            hunk.new.append("")
        elif line.startswith("\\ No newline"):
            pass
        i += 1
    if not patches:
        raise EditError("no file headers found; a unified diff starts with '--- a/path' and '+++ b/path'")
    for p in patches:
        if not p.hunks:
            raise EditError(f"no @@ hunks for {p.path}")
    return patches


def apply_hunks(text: str, hunks: list[Hunk], strict: bool = False) -> Applied:
    """Apply hunks in order. strict=True: old lines must sit exactly at old_start (no fuzz).

    Anchored mode treats old_start as a hint: it searches for the hunk's old lines
    (exact, then whitespace-tolerant) and takes the occurrence nearest the hint.
    """
    lines = text.splitlines()
    offset = 0          # how far earlier hunks moved later line numbers
    used: list[str] = []
    for k, h in enumerate(hunks, 1):
        hint = h.old_start - 1 + offset
        if not h.old:   # pure insertion: only the line number can place it
            at = max(0, min(h.old_start + offset, len(lines)))
            lines = _splice(lines, at, 0, h.new)
            offset += len(h.new)
            continue
        if strict:
            if lines[hint:hint + len(h.old)] != h.old:
                raise EditError(f"hunk {k} does not match at line {h.old_start} (strict mode).\n"
                                + closest_region(lines, h.old))
            at, level = hint, 0
        else:
            at = level = None
            for lvl in range(3):
                hits = find_block(lines, h.old, lvl)
                if hits:
                    at, level = min(hits, key=lambda s: abs(s - hint)), lvl
                    break
            if at is None:
                raise EditError(f"hunk {k} context not found in file.\n" + closest_region(lines, h.old))
        block = h.new if level < 2 else reindent(h.new, h.old, lines[at:at + len(h.old)])
        lines = _splice(lines, at, len(h.old), block)
        offset += len(h.new) - len(h.old) + (at - hint)
        used.append(LEVEL_NAMES[level] if at == hint else f"{LEVEL_NAMES[level]}, moved {at - hint:+d} lines")
    strategy = "; ".join(dict.fromkeys(used)) or "insert"
    return Applied(_join(lines, text.endswith("\n") or not text), strategy, len(hunks))


# ---------------------------------------------------------------- the tools

@tool(risk=Risk.WORKSPACE_WRITE)
def edit_file(ctx: ToolContext, path: str, search: str, replace: str, replace_all: bool = False) -> ToolOutput:
    """Replace an exact block of lines in a file (search/replace edit).

    Args:
        path: File path relative to the workspace root.
        search: The existing lines to replace, copied exactly, with enough context to be unique.
        replace: The new lines.
        replace_all: Replace every occurrence instead of requiring a unique match.
    """
    full = resolve(ctx, path)
    if not full.is_file():
        raise EditError(f"no such file: {path}")
    if ctx.files is not None:
        ctx.files.check_fresh(full)
    old = full.read_text()
    applied = apply_search_replace(old, search, replace, replace_all)
    full.write_text(applied.text)
    if ctx.files is not None:
        ctx.files.mark_read(full, applied.text)
    diff = make_diff(old, applied.text, path)
    return ToolOutput(f"edited {path} (match: {applied.strategy})\n{diff}", kind="patch",
                      data={"path": path, "diff": diff, "format": "search_replace",
                            "strategy": applied.strategy})


@tool(risk=Risk.WORKSPACE_WRITE)
def apply_patch(ctx: ToolContext, patch: str) -> ToolOutput:
    """Apply a unified diff to one or more files. Line numbers are hints; context lines must match.

    Args:
        patch: A unified diff with '--- a/path' / '+++ b/path' headers and @@ hunks.
    """
    results, diffs = [], []
    staged: list[tuple] = []
    for fp in parse_unified_diff(patch):   # apply all files or none
        full = resolve(ctx, fp.path)
        if fp.is_new:
            old = ""
        else:
            if not full.is_file():
                raise EditError(f"no such file: {fp.path}")
            if ctx.files is not None:
                ctx.files.check_fresh(full)
            old = full.read_text()
        applied = apply_hunks(old, fp.hunks)
        staged.append((full, fp.path, old, applied))
    for full, path, old, applied in staged:
        full.parent.mkdir(parents=True, exist_ok=True)
        full.write_text(applied.text)
        if ctx.files is not None:
            ctx.files.mark_read(full, applied.text)
        diffs.append(make_diff(old, applied.text, path))
        results.append(f"patched {path}: {applied.hunks} hunk(s), match: {applied.strategy}")
    diff = "".join(diffs)
    return ToolOutput("\n".join(results) + "\n" + diff, kind="patch",
                      data={"path": ",".join(p for _, p, _, _ in staged), "diff": diff,
                            "format": "unified_diff"})"""The event log: every action is one JSON line, appended and never rewritten.

    {"seq": 3, "step": 1, "t": 0.012, "type": "ToolCall", "data": {"id": "call_0001", ...}}

The log is the source of truth. The chat history the model sees is a projection of
it (`to_messages`), which makes three things easy: resuming a crashed run, replaying
a run in a viewer, and auditing what the agent did and who approved it.
"""

from __future__ import annotations

import json
import time
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any, Callable

from .messages import Message, ToolCall

EVENT_TYPES = ("UserMessage", "ModelResponse", "ToolCall", "ToolResult", "Patch", "TestResult",
               "Approval", "Compaction", "Checkpoint", "Error", "Final")


@dataclass
class Event:
    seq: int
    step: int
    t: float            # seconds since the log was opened
    type: str
    data: dict[str, Any]


class EventLog:
    """Append-only JSONL log. `path=None` keeps it in memory (tests, notebooks)."""

    def __init__(self, path: str | Path | None = None):
        self.path = Path(path) if path else None
        self.events: list[Event] = []
        self.subscribers: list[Callable[[Event], None]] = []
        self._t0 = time.monotonic()
        if self.path:
            self.path.parent.mkdir(parents=True, exist_ok=True)
            self.path.write_text("")  # a fresh run starts a fresh file

    def append(self, type: str, step: int, **data: Any) -> Event:
        if type not in EVENT_TYPES:
            raise ValueError(f"unknown event type {type!r}")
        ev = Event(len(self.events), step, round(time.monotonic() - self._t0, 4), type, data)
        self.events.append(ev)
        if self.path:
            with self.path.open("a") as f:  # one write per event: a crash loses at most one line
                f.write(json.dumps(asdict(ev), ensure_ascii=False) + "\n")
        for fn in self.subscribers:
            fn(ev)
        return ev

    def subscribe(self, fn: Callable[[Event], None]) -> None:
        """Observers (tracers, memory writers, UIs) see every event as it is appended."""
        self.subscribers.append(fn)

    def of_type(self, *types: str) -> list[Event]:
        return [e for e in self.events if e.type in types]

    @classmethod
    def load(cls, path: str | Path) -> "EventLog":
        log = cls()
        for line in Path(path).read_text().splitlines():
            if line.strip():
                log.events.append(Event(**json.loads(line)))
        return log

    def to_messages(self) -> list[Message]:
        """Rebuild the chat history from events, applying compactions in order."""
        history: list[tuple[int, Message]] = []
        for e in self.events:
            d = e.data
            if e.type == "UserMessage":
                history.append((e.seq, Message("user", d["content"])))
            elif e.type == "ModelResponse":
                calls = [ToolCall(c["name"], c["arguments"], id=c["id"]) for c in d.get("tool_calls", [])]
                history.append((e.seq, Message("assistant", d.get("text", ""), calls)))
            elif e.type == "ToolResult":
                history.append((e.seq, Message("tool", d["content"], tool_call_id=d["id"], name=d["name"])))
            elif e.type == "Compaction":
                # Cut by position: an earlier summary has a later seq than the messages it precedes.
                cut = next(i for i, (s, _) in enumerate(history) if s == d["kept_from_seq"])
                history = [(e.seq, Message("user", d["summary"]))] + history[cut:]
        return [m for _, m in history]"""Filesystem tools: read, list, write. Every path is checked against the workspace root.

The FileTracker enforces read-before-write. An edit based on a stale view of a
file (the model read it, something else changed it, the model edits from memory)
is the most common silent corruption in coding agents. We refuse such edits and
say why, which costs one extra read instead of a broken file.
"""

from __future__ import annotations

import hashlib
from dataclasses import dataclass, field
from pathlib import Path

from .permissions import Risk
from .tools import ToolContext, ToolError, ToolOutput, tool

IGNORED_DIRS = {".git", ".venv", "venv", "__pycache__", "node_modules", ".mypy_cache",
                ".pytest_cache", ".harness", ".ruff_cache", "dist", "build"}


def resolve(ctx: ToolContext, path: str) -> Path:
    """Workspace-relative path to an absolute one; refuse anything that escapes the root."""
    root = Path(ctx.workspace).resolve()
    full = (root / path).resolve()
    if not full.is_relative_to(root):
        raise ToolError(f"path {path!r} is outside the workspace")
    return full


def digest(text: str) -> str:
    return hashlib.sha1(text.encode()).hexdigest()[:12]


@dataclass
class FileTracker:
    """Remembers the content hash of every file the model has seen."""

    seen: dict[str, str] = field(default_factory=dict)

    def mark_read(self, path: Path, text: str) -> None:
        self.seen[str(path)] = digest(text)

    def check_fresh(self, path: Path) -> None:
        """Raise unless the model's last view of `path` matches what is on disk."""
        if not path.exists():
            return  # creating a new file needs no prior read
        key = str(path)
        if key not in self.seen:
            raise ToolError(f"read {path.name} before editing it")
        if self.seen[key] != digest(path.read_text()):
            raise ToolError(f"{path.name} changed since you last read it; read it again before editing")


def number_lines(text: str, start: int = 1) -> str:
    return "\n".join(f"{i:>5} | {line}" for i, line in enumerate(text.splitlines(), start))


@tool(risk=Risk.READ)
def read_file(ctx: ToolContext, path: str, start: int = 1, end: int | None = None) -> str:
    """Read a text file and return it with line numbers.

    Args:
        path: File path relative to the workspace root.
        start: First line to show (1-based).
        end: Last line to show (inclusive). Omit to read up to 400 lines.
    """
    full = resolve(ctx, path)
    if not full.is_file():
        raise ToolError(f"no such file: {path}")
    text = full.read_text(errors="replace")
    if ctx.files is not None:
        ctx.files.mark_read(full, text)
    lines = text.splitlines()
    end = min(end or start + 399, len(lines))
    body = number_lines("\n".join(lines[start - 1:end]), start)
    more = f"\n[lines {start}-{end} of {len(lines)}]" if end < len(lines) or start > 1 else ""
    return body + more


@tool(risk=Risk.READ)
def list_dir(ctx: ToolContext, path: str = ".", depth: int = 2) -> str:
    """List files and folders as an indented tree, skipping caches and virtualenvs.

    Args:
        path: Directory relative to the workspace root.
        depth: How many levels to descend.
    """
    root = resolve(ctx, path)
    if not root.is_dir():
        raise ToolError(f"not a directory: {path}")
    out: list[str] = []

    def walk(d: Path, level: int) -> None:
        for child in sorted(d.iterdir(), key=lambda p: (p.is_file(), p.name)):
            if child.name in IGNORED_DIRS or child.name.endswith(".pyc"):
                continue
            out.append("  " * level + child.name + ("/" if child.is_dir() else ""))
            if child.is_dir() and level + 1 < depth:
                walk(child, level + 1)

    walk(root, 0)
    return "\n".join(out) or "(empty)"


@tool(risk=Risk.WORKSPACE_WRITE)
def write_file(ctx: ToolContext, path: str, content: str) -> ToolOutput:
    """Create a file or replace its whole content (whole-file rewrite).

    Args:
        path: File path relative to the workspace root.
        content: The complete new file content.
    """
    from .editing import make_diff

    full = resolve(ctx, path)
    if ctx.files is not None:
        ctx.files.check_fresh(full)
    old = full.read_text() if full.exists() else ""
    full.parent.mkdir(parents=True, exist_ok=True)
    full.write_text(content)
    if ctx.files is not None:
        ctx.files.mark_read(full, content)
    diff = make_diff(old, content, path)
    return ToolOutput(f"wrote {path} ({len(content.splitlines())} lines)\n{diff}",
                      kind="patch", data={"path": path, "diff": diff, "format": "whole_file"})"""Git integration: status, diff, log, and checkpoints that never touch the user's branch.

A checkpoint is a commit object built from a temporary index and stored under
refs/harness/checkpoints/. The user's HEAD, branch and staging area are left alone,
so the agent can save and restore the working tree as often as it likes.
"""

from __future__ import annotations

import os
import subprocess
import tempfile
from pathlib import Path

from .permissions import Risk
from .tools import ToolContext, ToolError, tool

REF_PREFIX = "refs/harness/checkpoints/"


def git(root: Path, *args: str, env: dict | None = None, check: bool = True) -> str:
    res = subprocess.run(["git", *args], cwd=root, capture_output=True, text=True,
                         env={**os.environ, **(env or {})})
    if check and res.returncode != 0:
        raise ToolError(f"git {' '.join(args)} failed: {res.stderr.strip()}")
    return res.stdout


def is_repo(root: Path) -> bool:
    return (Path(root) / ".git").exists()


def init_repo(root: Path, message: str = "initial commit") -> None:
    """Make `root` a git repo with one commit (used for temp workspaces)."""
    ident = {"GIT_AUTHOR_NAME": "harness", "GIT_AUTHOR_EMAIL": "harness@example.com",
             "GIT_COMMITTER_NAME": "harness", "GIT_COMMITTER_EMAIL": "harness@example.com"}
    git(root, "init", "-q", "-b", "main")
    git(root, "add", "-A")
    git(root, "commit", "-q", "-m", message, env=ident)


def create_checkpoint(root: Path, label: str) -> str:
    """Snapshot the working tree (tracked + untracked, minus ignored). Returns the commit sha."""
    with tempfile.TemporaryDirectory() as tmp:
        env = {"GIT_INDEX_FILE": str(Path(tmp) / "index"),
               "GIT_AUTHOR_NAME": "harness", "GIT_AUTHOR_EMAIL": "harness@example.com",
               "GIT_COMMITTER_NAME": "harness", "GIT_COMMITTER_EMAIL": "harness@example.com"}
        git(root, "add", "-A", env=env)
        tree = git(root, "write-tree", env=env).strip()
    head = git(root, "rev-parse", "--verify", "-q", "HEAD", check=False).strip()
    parent = ["-p", head] if head else []
    sha = git(root, "commit-tree", tree, *parent, "-m", f"harness checkpoint: {label}", env=env).strip()
    n = len(list_checkpoints(root))
    git(root, "update-ref", f"{REF_PREFIX}{n:03d}", sha)
    return sha


def list_checkpoints(root: Path) -> list[tuple[str, str]]:
    out = git(root, "for-each-ref", "--format=%(refname) %(objectname)", REF_PREFIX, check=False)
    return [tuple(line.split()) for line in out.splitlines() if line.strip()]  # type: ignore[misc]


def restore_checkpoint(root: Path, sha: str) -> list[str]:
    """Make the working tree equal the checkpoint. Returns paths that were deleted."""
    git(root, "cat-file", "-e", f"{sha}^{{commit}}")
    in_checkpoint = set(git(root, "ls-tree", "-r", "--name-only", sha).splitlines())
    present = set(git(root, "ls-files", "--cached", "--others", "--exclude-standard").splitlines())
    removed = sorted(p for p in present - in_checkpoint if (Path(root) / p).exists())
    for p in removed:
        (Path(root) / p).unlink()
    git(root, "restore", f"--source={sha}", "--worktree", "--", ".")
    return removed


@tool(risk=Risk.READ)
def git_status(ctx: ToolContext) -> str:
    """Show changed, staged and untracked files (git status --short)."""
    return git(Path(ctx.workspace), "status", "--short", "--branch").strip() or "clean"


@tool(risk=Risk.READ)
def git_diff(ctx: ToolContext, path: str = "", staged: bool = False) -> str:
    """Show the diff of uncommitted changes.

    Args:
        path: Limit the diff to one file or directory.
        staged: Show staged changes instead of working-tree changes.
    """
    args = ["diff", "--no-color"] + (["--staged"] if staged else []) + (["--", path] if path else [])
    return git(Path(ctx.workspace), *args).strip() or "no changes"


@tool(risk=Risk.READ)
def git_log(ctx: ToolContext, n: int = 10) -> str:
    """Show recent commits, one per line.

    Args:
        n: Number of commits.
    """
    return git(Path(ctx.workspace), "log", f"-{n}", "--oneline", "--no-color").strip()


@tool(risk=Risk.WORKSPACE_WRITE)
def checkpoint(ctx: ToolContext, label: str) -> str:
    """Save the current working tree so it can be restored later with revert_to_checkpoint.

    Args:
        label: A short description, for example "before refactor".
    """
    sha = create_checkpoint(Path(ctx.workspace), label)
    return f"checkpoint {sha[:10]} saved ({label})"


@tool(risk=Risk.WORKSPACE_WRITE)
def revert_to_checkpoint(ctx: ToolContext, checkpoint_id: str) -> str:
    """Restore the working tree to a checkpoint, discarding later edits.

    Args:
        checkpoint_id: The id printed by checkpoint (a commit sha prefix).
    """
    removed = restore_checkpoint(Path(ctx.workspace), checkpoint_id)
    extra = f"; removed {', '.join(removed)}" if removed else ""
    return f"restored working tree to {checkpoint_id[:10]}{extra}""""The smallest agent loop that works, kept as the reference the full Agent grows from."""

from __future__ import annotations

from typing import Callable


def run_minimal(model, tools: dict[str, Callable[..., str]], task: str) -> list[dict]:
    context = [{"role": "user", "content": task}]
    while True:
        response = model.complete(context, tools=[])
        context.append(response.to_message().to_dict())
        if response.final:
            break
        for call in response.tool_calls:
            result = tools[call.name](**call.arguments)
            context.append({"role": "tool", "tool_call_id": call.id, "content": str(result)})
    return context"""The data that flows around the loop: messages, tool calls, model responses.

Everything is a plain dataclass that converts to the OpenAI-style chat dict, because
that is the format both Hugging Face chat templates and OpenAI-compatible servers accept.
"""

from __future__ import annotations

import itertools
import json
from dataclasses import dataclass, field
from typing import Any, Literal

Role = Literal["system", "user", "assistant", "tool"]

_ids = itertools.count(1)


def new_call_id() -> str:
    """Short, deterministic ids so event logs diff cleanly between runs."""
    return f"call_{next(_ids):04d}"


def reset_call_ids() -> None:
    """Restart the id counter (tests and demos call this for reproducible logs)."""
    global _ids
    _ids = itertools.count(1)


@dataclass
class ToolCall:
    """One request from the model to run one tool.

    `arguments` is already decoded JSON. `raw` keeps the exact text the model wrote,
    which is what we show back to the model when the call is malformed.
    """

    name: str
    arguments: dict[str, Any]
    id: str = field(default_factory=new_call_id)
    raw: str = field(default="", compare=False)  # provenance, not identity: a replayed call has none

    def to_dict(self) -> dict[str, Any]:
        return {"id": self.id, "type": "function",
                "function": {"name": self.name, "arguments": self.arguments}}


@dataclass
class Message:
    """One chat message. Tool results use role="tool" and point at the call they answer."""

    role: Role
    content: str = ""
    tool_calls: list[ToolCall] = field(default_factory=list)
    tool_call_id: str | None = None
    name: str | None = None

    def to_dict(self) -> dict[str, Any]:
        d: dict[str, Any] = {"role": self.role, "content": self.content}
        if self.tool_calls:
            d["tool_calls"] = [c.to_dict() for c in self.tool_calls]
        if self.tool_call_id is not None:
            d["tool_call_id"] = self.tool_call_id
        if self.name is not None:
            d["name"] = self.name
        return d

    @classmethod
    def from_dict(cls, d: dict[str, Any]) -> "Message":
        calls = [ToolCall(name=c["function"]["name"], arguments=c["function"]["arguments"], id=c["id"])
                 for c in d.get("tool_calls", [])]
        return cls(role=d["role"], content=d.get("content", ""), tool_calls=calls,
                   tool_call_id=d.get("tool_call_id"), name=d.get("name"))


@dataclass
class Usage:
    """Token accounting for one model call."""

    prompt_tokens: int = 0
    completion_tokens: int = 0

    @property
    def total(self) -> int:
        return self.prompt_tokens + self.completion_tokens


@dataclass
class ModelResponse:
    """What a model client returns for one call.

    `parse_errors` is non-empty when the model tried to call a tool but wrote
    something we could not decode. The loop feeds those errors back instead of
    treating the turn as a final answer.
    """

    text: str = ""
    tool_calls: list[ToolCall] = field(default_factory=list)
    usage: Usage = field(default_factory=Usage)
    parse_errors: list[str] = field(default_factory=list)
    raw: str = ""

    @property
    def final(self) -> bool:
        return not self.tool_calls and not self.parse_errors

    def to_message(self) -> Message:
        return Message(role="assistant", content=self.text, tool_calls=list(self.tool_calls))


def dumps(obj: Any) -> str:
    """Compact, key-sorted JSON: stable bytes for logs and for token counts."""
    return json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(",", ":"))"""Turn model text into structured tool calls, or into precise error feedback.

Models trained on the Hermes / Qwen format write calls like:

    <tool_call>
    {"name": "read_file", "arguments": {"path": "calc.py"}}
    </tool_call>

The parser is strict about structure but forgiving about the small slips that
real models make (arguments as a JSON string, "parameters" instead of "arguments").
Anything it cannot repair becomes a parse error that is shown back to the model.
"""

from __future__ import annotations

import json
import re
from typing import Any

from .messages import ModelResponse, ToolCall, Usage

TOOL_CALL_RE = re.compile(r"<tool_call>\s*(.*?)\s*(?:</tool_call>|$)", re.S)
FENCED_RE = re.compile(r"```(?:json)?\s*(\{.*?\})\s*```", re.S)


def _decode_call(blob: str) -> tuple[ToolCall | None, str | None]:
    """Decode one JSON blob into a ToolCall, or explain why not."""
    try:
        obj: Any = json.loads(blob)
    except json.JSONDecodeError as e:
        snippet = blob[max(0, e.pos - 30): e.pos + 30].replace("\n", "\\n")
        return None, f"invalid JSON in tool call ({e.msg} at char {e.pos}): ...{snippet}..."
    if not isinstance(obj, dict):
        return None, f"tool call must be a JSON object, got {type(obj).__name__}"
    name = obj.get("name")
    if not isinstance(name, str) or not name:
        return None, 'tool call needs a string "name" field'
    args = obj.get("arguments", obj.get("parameters", {}))
    if isinstance(args, str):           # some models double-encode the arguments
        try:
            args = json.loads(args) if args.strip() else {}
        except json.JSONDecodeError as e:
            return None, f"arguments for {name!r} are a string that is not valid JSON ({e.msg})"
    if not isinstance(args, dict):
        return None, f"arguments for {name!r} must be a JSON object"
    return ToolCall(name=name, arguments=args, raw=blob), None


def parse_tool_calls(text: str) -> tuple[str, list[ToolCall], list[str]]:
    """Split model output into (visible text, tool calls, parse errors).

    Returns visible text (str), calls (list[ToolCall], zero or more) and
    errors (list[str], zero or more). A turn can contain both good and bad calls.
    """
    blobs = TOOL_CALL_RE.findall(text)
    visible = TOOL_CALL_RE.sub("", text).strip()
    if not blobs:
        # Fallback: a lone fenced JSON object that looks like a call.
        fenced = [b for b in FENCED_RE.findall(text) if '"name"' in b]
        if fenced:
            blobs, visible = fenced, FENCED_RE.sub("", text).strip()
    calls: list[ToolCall] = []
    errors: list[str] = []
    for blob in blobs:
        call, err = _decode_call(blob)
        if call is not None:
            calls.append(call)
        else:
            errors.append(err or "unparseable tool call")
    if "<tool_call>" in text and not blobs:
        errors.append("found <tool_call> but no JSON body")
    return visible, calls, errors


def response_from_text(text: str, usage: Usage | None = None) -> ModelResponse:
    """Build a ModelResponse from raw generated text (used by text-only model clients)."""
    visible, calls, errors = parse_tool_calls(text)
    return ModelResponse(text=visible, tool_calls=calls, parse_errors=errors,
                         usage=usage or Usage(), raw=text)


def format_call_errors(call: ToolCall | None, errors: list[str]) -> str:
    """The feedback message for a call that cannot run. Specific errors fix themselves faster."""
    head = f"Tool call {call.name!r} was rejected:" if call else "Your tool call could not be parsed:"
    lines = [head] + [f"- {e}" for e in errors]
    lines.append('Reply with <tool_call>{"name": ..., "arguments": {...}}</tool_call> using valid JSON.')
    return "\n".join(lines)"""Planning state: a checklist the model maintains and the harness re-shows every turn.

    [x] inspect the repository
    [x] reproduce the failing test
    [>] fix median for even-length input
    [ ] run the tests again

The plan lives outside the chat history, so it survives compaction. That is the
point: after the history is summarised, the model still knows where it is.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field

from .tools import ToolContext, ToolError, tool

MARKS = {"[ ]": "pending", "[>]": "in_progress", "[x]": "done", "[-]": "skipped"}
SYMBOL = {v: k for k, v in MARKS.items()}


@dataclass
class PlanStep:
    title: str
    status: str = "pending"


@dataclass
class Plan:
    steps: list[PlanStep] = field(default_factory=list)

    def render(self) -> str:
        return "\n".join(f"{SYMBOL[s.status]} {s.title}" for s in self.steps) or "(no plan yet)"

    @property
    def current(self) -> PlanStep | None:
        return next((s for s in self.steps if s.status == "in_progress"), None)

    def set_from_lines(self, lines: list[str]) -> None:
        steps = []
        for raw in lines:
            m = re.match(r"^\s*(\[[ >x\-]\])\s*(.+)$", raw)
            if not m:
                raise ToolError(f"plan item {raw!r} must start with [ ], [>], [x] or [-]")
            steps.append(PlanStep(m.group(2).strip(), MARKS[m.group(1)]))
        if sum(s.status == "in_progress" for s in steps) > 1:
            raise ToolError("at most one plan item can be in progress ([>])")
        self.steps = steps


@tool
def update_plan(ctx: ToolContext, items: list[str]) -> str:
    """Replace the task plan. Mark items [ ] pending, [>] in progress, [x] done, [-] skipped.

    Args:
        items: The full plan, one item per entry, for example ["[x] reproduce", "[>] fix", "[ ] test"].
    """
    if ctx.plan is None:
        raise ToolError("planning is not enabled")
    ctx.plan.set_from_lines(items)
    return "plan updated:\n" + ctx.plan.render()"""The permission layer: classify every action by blast radius, ask only when it matters.

Four levels, ordered by how much damage a wrong call can do:

    READ             look at the workspace (read_file, search, git status)
    WORKSPACE_WRITE  change files inside the workspace (write, patch, run tests)
    EXTERNAL         side effects outside the workspace (network, package installs, git push)
    DANGEROUS        hard or impossible to undo (rm -rf outside, sudo, force-push, curl | sh)

A policy auto-approves everything up to a threshold and sends the rest to an
approval callback (a human at a prompt, or a test double).
"""

from __future__ import annotations

import re
import shlex
from dataclasses import dataclass
from enum import IntEnum
from typing import Callable


class Risk(IntEnum):
    READ = 0
    WORKSPACE_WRITE = 1
    EXTERNAL = 2
    DANGEROUS = 3


# Patterns are deliberately conservative: a false "dangerous" costs one prompt,
# a false "read" can cost the user's home directory.
_DANGEROUS = [
    r"\brm\s+(-[a-zA-Z]*[rf][a-zA-Z]*\s+)+(/|~|\$HOME|\.\.)",  # rm -rf outside the workspace
    r"\bsudo\b", r"\bmkfs\b", r"\bdd\s+if=", r":\(\)\s*\{",      # privilege, disks, fork bomb
    r"\bgit\s+push\b.*(--force|-f\b)", r"\bgit\s+reset\s+--hard\b", r"\bgit\s+clean\s+-[a-z]*f",
    r"(curl|wget)\b[^|]*\|\s*(ba|z)?sh\b", r"\bchmod\s+-R\s+777\b", r">\s*/dev/sd",
]
_EXTERNAL = [
    r"\b(curl|wget|ssh|scp|rsync|nc|telnet)\b", r"\bgit\s+(push|fetch|pull|clone)\b",
    r"\b(pip|pip3|uv|npm|pnpm|yarn|brew|apt|apt-get|cargo)\s+(install|add|remove|uninstall)\b",
    r"\bdocker\b", r"\bkill(all)?\b",
]
_READ_ONLY_PROGRAMS = {
    "ls", "cat", "head", "tail", "wc", "grep", "rg", "find", "pwd", "echo", "which", "file",
    "stat", "diff", "tree", "du", "sort", "uniq", "cut",
}
_READ_ONLY_GIT = {"status", "diff", "log", "show", "blame", "branch", "rev-parse", "ls-files"}


def classify_command(command: str) -> Risk:
    """Risk of a shell command string. Unknown programs default to WORKSPACE_WRITE."""
    for pattern in _DANGEROUS:
        if re.search(pattern, command):
            return Risk.DANGEROUS
    for pattern in _EXTERNAL:
        if re.search(pattern, command):
            return Risk.EXTERNAL
    # Redirection or chaining can turn a read into a write, so only simple commands
    # made entirely of read-only programs count as READ.
    if re.search(r"[>;&`]|\$\(", command):
        return Risk.WORKSPACE_WRITE
    try:
        parts = [shlex.split(seg) for seg in command.split("|")]
    except ValueError:
        return Risk.WORKSPACE_WRITE
    for words in parts:
        if not words:
            return Risk.WORKSPACE_WRITE
        prog = words[0]
        if prog == "git" and len(words) > 1 and words[1] in _READ_ONLY_GIT:
            continue
        if prog == "find" and any(w in ("-delete", "-exec") for w in words):
            return Risk.WORKSPACE_WRITE
        if prog not in _READ_ONLY_PROGRAMS:
            return Risk.WORKSPACE_WRITE
    return Risk.READ


@dataclass
class Decision:
    """The outcome of one permission check. Logged as an Approval event."""

    allowed: bool
    risk: Risk
    reason: str
    asked: bool


# An approver sees the tool name, its arguments and the risk; returns True to allow.
Approver = Callable[[str, dict, Risk], bool]


def deny_all(name: str, arguments: dict, risk: Risk) -> bool:
    return False


@dataclass
class PermissionPolicy:
    """Auto-approve up to `auto_approve`; ask the approver above it.

    `deny_above` is a hard ceiling no approver can lift (e.g. CI runs that must
    never touch the network).
    """

    auto_approve: Risk = Risk.WORKSPACE_WRITE
    approver: Approver = deny_all
    deny_above: Risk = Risk.DANGEROUS

    def check(self, name: str, arguments: dict, risk: Risk) -> Decision:
        if risk > self.deny_above:
            return Decision(False, risk, f"{risk.name} actions are disabled by policy", asked=False)
        if risk <= self.auto_approve:
            return Decision(True, risk, f"auto-approved ({risk.name} <= {self.auto_approve.name})", asked=False)
        allowed = bool(self.approver(name, arguments, risk))
        reason = "approved by user" if allowed else "denied by user"
        return Decision(allowed, risk, reason, asked=True)"""Print a JSONL event log as a readable transcript.

    python -m harness.replay runs/demo/events.jsonl
"""

from __future__ import annotations

import sys

from .events import Event, EventLog


def _clip(text: str, n: int = 6) -> str:
    lines = text.rstrip().splitlines()
    more = f"\n      ... ({len(lines) - n} more lines)" if len(lines) > n else ""
    return "\n".join("      " + ln for ln in lines[:n]) + more


def _short(value: object, n: int = 40) -> str:
    text = repr(value)
    return text if len(text) <= n else text[: n - 3] + "..."


def format_event(e: Event) -> str:
    d = e.data
    head = f"[{e.seq:>3}] step {e.step:>2}  {e.type:<13}"
    if e.type == "UserMessage":
        return f"{head} {d.get('kind', 'task')}\n{_clip(d['content'], 4)}"
    if e.type == "ModelResponse":
        calls = ", ".join(c["name"] for c in d["tool_calls"]) or (
            "(malformed call)" if d["parse_errors"] else "(final answer)")
        extra = f"  parse errors: {len(d['parse_errors'])}" if d["parse_errors"] else ""
        ctx = sum(d.get("context", {}).values())
        return f"{head} {d['text'][:70]!r} -> {calls}{extra}  [context ~{ctx} tok]"
    if e.type == "ToolCall":
        args = ", ".join(f"{k}={_short(v)}" for k, v in d["arguments"].items())
        return f"{head} {d['name']}({args})"
    if e.type == "ToolResult":
        flag = "ERROR " if d["is_error"] else ""
        return f"{head} {flag}{d['name']}\n{_clip(d['content'])}"
    if e.type == "Approval":
        return f"{head} {d['name']} risk={d['risk']} allowed={d['allowed']} ({d['reason']})"
    if e.type == "Patch":
        return f"{head} {d['path']} via {d['format']}"
    if e.type == "TestResult":
        return f"{head} {d['check']} {d['status']} passed={d['passed']} failed={d['failed']}"
    if e.type == "Compaction":
        return (f"{head} dropped {d['dropped_messages']} messages, "
                f"{d['tokens_before']} -> {d['tokens_after']} tokens")
    return f"{head} {d}"


def main(argv: list[str]) -> None:
    for e in EventLog.load(argv[0]).events:
        print(format_event(e))


if __name__ == "__main__":
    main(sys.argv[1:])"""The repository map: the whole codebase as a few hundred tokens of signatures.

    stats.py
     ├ import math
     ├ def mean(xs: list[float]) -> float
     └ class Summary
        └ def describe(self) -> str

Files are ranked by how often other files use their symbols (a one-step version of
the PageRank ranking Aider uses), plus a boost for names the task mentions, and the
map is cut to a token budget. The model gets an outline first and reads files on demand.
"""

from __future__ import annotations

import re
from pathlib import Path

from .search import FileSymbols, SymbolIndex
from .tokens import count_tokens
from .tools import ToolContext, tool


def rank_files(idx: SymbolIndex, focus: str = "") -> list[tuple[str, float]]:
    """Score = cross-file references to this file's symbols + 5 per symbol named in `focus`."""
    words = set(re.findall(r"\w+", focus.lower()))
    scores: dict[str, float] = {}
    for path, fs in idx.files.items():
        defined = {s.name.split(".")[-1] for s in fs.symbols}
        refs = sum(len(defined & other.names_used) for p, other in idx.files.items() if p != path)
        stem_hits = sum(w in words for w in re.findall(r"\w+", Path(path).stem.lower()))
        named = sum(n.lower() in words for n in defined)
        scores[path] = refs + 5 * (named + stem_hits)
    return sorted(scores.items(), key=lambda kv: (-kv[1], kv[0]))


def render_file(fs: FileSymbols) -> str:
    items = [("import " + ", ".join(fs.imports), 0)] if fs.imports else []
    items += [(s.signature, s.name.count(".")) for s in fs.symbols]
    def is_last(i: int) -> bool:
        for _, d in items[i + 1:]:
            if d <= items[i][1]:
                return d < items[i][1]
        return True

    lines = [fs.path]
    parent_last = True
    for i, (text, depth) in enumerate(items):
        if depth == 0:
            parent_last = is_last(i)
            lines.append(" " + ("└ " if parent_last else "├ ") + text)
        else:  # a method: draw the parent's vertical rule unless the class was the last item
            rule = "   " if parent_last else "│  "
            lines.append(" " + rule + ("└ " if is_last(i) else "├ ") + text)
    return "\n".join(lines)


def build_repo_map(root: Path, max_tokens: int = 1024, focus: str = "") -> str:
    """Render ranked file outlines until the token budget is spent."""
    idx = SymbolIndex(root)
    blocks, used, skipped = [], 0, 0
    for path, _ in rank_files(idx, focus):
        block = render_file(idx.files[path])
        cost = count_tokens(block)
        if used + cost > max_tokens:
            skipped += 1
            continue
        blocks.append(block)
        used += cost
    if skipped:
        blocks.append(f"[{skipped} more files not shown; use find_files or search]")
    return "\n".join(blocks)


@tool
def repo_map(ctx: ToolContext, focus: str = "", max_tokens: int = 1024) -> str:
    """Show a compact outline of the repository: files, imports, classes and function signatures.

    Args:
        focus: Words from the task; files defining matching names are shown first.
        max_tokens: Size budget for the map.
    """
    return build_repo_map(Path(ctx.workspace), max_tokens, focus)"""Where commands actually run.

Two backends with one interface (`Sandbox.run(command, timeout) -> ExecResult`):

* `LocalSandbox`: a temp copy of the workspace, a scrubbed environment, rlimits
  (CPU seconds, file size, open files), a memory watchdog, and network denial via
  macOS `sandbox-exec` or Linux `unshare -n` when available. Good for laptops and CI.
* `DockerSandbox`: the same contract inside a throwaway container with `--network none`,
  `--cpus`, `--memory`, `--pids-limit`, no capabilities, the host user's uid and a
  bind-mounted workspace. Stronger isolation, needs a Docker daemon.

Both share `run_process`, which owns the hard part: timeouts that kill the whole
process group, and output capture that cannot run out of memory.
"""

from __future__ import annotations

import os
import shutil
import signal
import subprocess
import sys
import tempfile
import threading
import time
import uuid
from collections import deque
from dataclasses import dataclass, field
from pathlib import Path, PurePosixPath
from typing import Callable, Protocol


@dataclass
class ExecResult:
    command: str
    exit_code: int | None           # None if we killed it before it exited
    stdout: str
    stderr: str
    duration_s: float
    timed_out: bool = False
    killed_reason: str | None = None  # "timeout" | "memory" | None
    stdout_bytes: int = 0             # total produced, even if capture dropped some
    stderr_bytes: int = 0

    @property
    def ok(self) -> bool:
        return self.exit_code == 0 and not self.timed_out


@dataclass
class Limits:
    timeout_s: float = 60.0
    cpu_s: int | None = 120           # RLIMIT_CPU: kernel sends SIGXCPU
    memory_mb: int | None = 2048      # watchdog everywhere, RLIMIT_AS on Linux too
    file_size_mb: int | None = 256    # RLIMIT_FSIZE: a runaway log cannot fill the disk
    open_files: int | None = 1024
    network: bool = False             # False = deny where the OS lets us
    capture_bytes: int = 1_000_000    # per stream, head + tail kept


class Sandbox(Protocol):
    workspace: Path
    python: str

    def run(self, command: str, timeout: float | None = None, cwd: str = ".") -> ExecResult: ...


def _inside_workspace(workspace: Path, cwd: str) -> Path:
    """Resolve `cwd` against the workspace and refuse anything that leaves it."""
    root = Path(workspace).resolve()
    path = (root / cwd).resolve()
    if not path.is_relative_to(root):
        raise ValueError(f"cwd {cwd!r} escapes the workspace")
    return path


# ---------------------------------------------------------------- process core

class _Capture:
    """Keep the first and last `cap/2` bytes of a stream. Constant memory for any output size."""

    def __init__(self, cap: int):
        self.half = cap // 2
        self.head = bytearray()
        self.tail: deque[bytes] = deque()
        self.tail_len = 0
        self.total = 0

    def feed(self, chunk: bytes) -> None:
        self.total += len(chunk)
        room = self.half - len(self.head)
        if room > 0:
            self.head += chunk[:room]
            chunk = chunk[room:]
        if chunk:
            self.tail.append(chunk)
            self.tail_len += len(chunk)
            while self.tail_len - len(self.tail[0]) >= self.half:
                self.tail_len -= len(self.tail.popleft())

    def text(self) -> str:
        tail = b"".join(self.tail)
        dropped = self.total - len(self.head) - len(tail)
        mid = f"\n... [{dropped} bytes not captured] ...\n".encode() if dropped > 0 else b""
        return (bytes(self.head) + mid + tail).decode("utf-8", errors="replace")


def _pump(stream, cap: _Capture) -> None:
    for chunk in iter(lambda: stream.read1(65536), b""):
        cap.feed(chunk)


def _group_rss_mb(pgid: int) -> float:
    """Resident memory of every process in a group (ps is portable across macOS and Linux)."""
    out = subprocess.run(["ps", "-axo", "pgid=,rss="], capture_output=True, text=True).stdout
    kb = sum(int(r) for g, r in (ln.split() for ln in out.splitlines() if ln.strip()) if int(g) == pgid)
    return kb / 1024


def kill_group(pgid: int, grace_s: float = 0.5) -> None:
    """SIGTERM the group, then SIGKILL whatever is left. Orphans included."""
    for sig in (signal.SIGTERM, signal.SIGKILL):
        try:
            os.killpg(pgid, sig)
        except (ProcessLookupError, PermissionError):
            return
        time.sleep(grace_s if sig == signal.SIGTERM else 0)


def run_process(argv: list[str], cwd: Path, env: dict[str, str], timeout_s: float,
                preexec: Callable[[], None] | None = None, memory_mb: int | None = None,
                capture_bytes: int = 1_000_000, label: str | None = None,
                on_kill: Callable[[], None] | None = None) -> ExecResult:
    """Run argv in its own session; enforce the timeout and memory cap on the whole group."""
    start = time.monotonic()
    proc = subprocess.Popen(argv, cwd=cwd, env=env, stdin=subprocess.DEVNULL,
                            stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                            start_new_session=True, preexec_fn=preexec)
    pgid = proc.pid  # start_new_session makes the child a group leader
    out, err = _Capture(capture_bytes), _Capture(capture_bytes)
    readers = [threading.Thread(target=_pump, args=(proc.stdout, out), daemon=True),
               threading.Thread(target=_pump, args=(proc.stderr, err), daemon=True)]
    for t in readers:
        t.start()

    killed: str | None = None
    ticks = 0
    while proc.poll() is None:
        ticks += 1
        if time.monotonic() - start > timeout_s:
            killed = "timeout"
        elif memory_mb is not None and ticks % 5 == 0 and _group_rss_mb(pgid) > memory_mb:
            killed = "memory"  # polled every ~0.25 s: `ps` is too slow to call every tick
        if killed:
            if on_kill:
                on_kill()
            kill_group(pgid)
            break
        try:
            proc.wait(timeout=0.05)  # returns as soon as the child exits; a sleep would add 50 ms to every command
        except subprocess.TimeoutExpired:
            pass
    proc.wait()
    # The leader exited, but `cmd &` children may still hold the pipes open.
    # Kill the rest of the group so nothing outlives the tool call.
    kill_group(pgid, grace_s=0.1)
    for t in readers:
        t.join(timeout=2)
    return ExecResult(command=label or " ".join(argv),
                      exit_code=None if killed else proc.returncode,
                      stdout=out.text(), stderr=err.text(),
                      duration_s=time.monotonic() - start,
                      timed_out=killed == "timeout", killed_reason=killed,
                      stdout_bytes=out.total, stderr_bytes=err.total)


# ---------------------------------------------------------------- local backend

_SAFE_ENV_KEYS = ("PATH", "LANG", "LC_ALL", "TERM", "TMPDIR", "SYSTEMROOT")
_COPY_IGNORE = shutil.ignore_patterns(".venv", "__pycache__", ".mypy_cache", ".pytest_cache",
                                      "node_modules", "*.pyc")
_DENY_NETWORK_PROFILE = "(version 1)(allow default)(deny network*)"


def _rlimits(limits: Limits) -> Callable[[], None]:
    import resource

    def apply() -> None:
        def cap(res: int, value: int) -> None:
            try:
                resource.setrlimit(res, (value, value))
            except (ValueError, OSError):
                pass  # some kernels refuse some limits; the watchdog still covers memory
        if limits.cpu_s:
            cap(resource.RLIMIT_CPU, limits.cpu_s)
        if limits.file_size_mb:
            cap(resource.RLIMIT_FSIZE, limits.file_size_mb * 2**20)
        if limits.open_files:
            cap(resource.RLIMIT_NOFILE, limits.open_files)
        if limits.memory_mb and sys.platform.startswith("linux"):
            cap(resource.RLIMIT_AS, limits.memory_mb * 2**20)  # macOS does not enforce RLIMIT_AS
    return apply


def network_wrapper() -> list[str] | None:
    """argv prefix that denies network for the child, or None if this OS offers none."""
    if sys.platform == "darwin" and Path("/usr/bin/sandbox-exec").exists():
        return ["/usr/bin/sandbox-exec", "-p", _DENY_NETWORK_PROFILE]
    if sys.platform.startswith("linux") and shutil.which("unshare"):
        return ["unshare", "--net", "--map-root-user"]
    return None


@dataclass
class LocalSandbox:
    """Restricted subprocess sandbox rooted at `workspace`.

    Not a security boundary against a determined attacker (same user, same kernel).
    It is a guard rail against accidents: runaway loops, giant outputs, stray network calls.
    """

    workspace: Path
    limits: Limits = field(default_factory=Limits)
    extra_env: dict[str, str] = field(default_factory=dict)
    owns_workspace: bool = False
    python: str = sys.executable      # interpreter used by the verification tools

    @classmethod
    def from_copy(cls, source: Path, limits: Limits | None = None, **kw) -> "LocalSandbox":
        """Copy `source` into a fresh temp directory and work there; the original is never touched."""
        root = Path(tempfile.mkdtemp(prefix="harness-ws-"))
        dest = root / Path(source).name
        shutil.copytree(source, dest, ignore=_COPY_IGNORE, symlinks=True)
        return cls(dest, limits or Limits(), owns_workspace=True, **kw)

    def env(self) -> dict[str, str]:
        env = {k: os.environ[k] for k in _SAFE_ENV_KEYS if k in os.environ}
        # No API keys, no tokens, no user config leak into commands the model writes.
        env.update(HOME=str(self.workspace), PYTHONDONTWRITEBYTECODE="1", PYTHONUNBUFFERED="1")
        if not self.limits.network:
            env.update(HTTP_PROXY="http://127.0.0.1:9", HTTPS_PROXY="http://127.0.0.1:9", NO_PROXY="")
        env.update(self.extra_env)
        return env

    def resolve_cwd(self, cwd: str) -> Path:
        return _inside_workspace(self.workspace, cwd)

    def run(self, command: str, timeout: float | None = None, cwd: str = ".") -> ExecResult:
        argv = ["/bin/sh", "-c", command]
        if not self.limits.network and (wrap := network_wrapper()):
            argv = wrap + argv
        return run_process(argv, self.resolve_cwd(cwd), self.env(),
                           timeout_s=timeout or self.limits.timeout_s,
                           preexec=_rlimits(self.limits), memory_mb=self.limits.memory_mb,
                           capture_bytes=self.limits.capture_bytes, label=command)

    def cleanup(self) -> None:
        if self.owns_workspace:
            shutil.rmtree(self.workspace.parent, ignore_errors=True)


# ---------------------------------------------------------------- docker backend

DEFAULT_IMAGE = "python:3.12-slim"


def _remove_container(name: str) -> None:
    """`rm -f` handles a container that is running or only created. An error means it is already gone."""
    try:
        subprocess.run(["docker", "rm", "-f", name], capture_output=True, timeout=30)
    except (subprocess.TimeoutExpired, OSError):
        pass


def docker_unusable_reason(image: str = DEFAULT_IMAGE) -> str | None:
    """Why real containers cannot run on this machine, or None if they can.

    It checks the machine and uses none of DockerSandbox's flags, so a bug in
    `docker_argv` fails the tests instead of skipping them. It never pulls, so an
    offline test run stays offline.
    """
    if not shutil.which("docker"):
        return "docker is not installed"
    name = f"ct-c10-probe-{uuid.uuid4().hex[:8]}"
    checks = (("the Docker daemon is not usable", ["docker", "info"]),
              (f"image {image} is not present (run: docker pull {image})", ["docker", "image", "inspect", image]),
              ("a container cannot start", ["docker", "run", "--rm", "--name", name, "--network", "none",
                                            "--memory", "64m", "--cpus", "0.5", "--pids-limit", "16", image, "true"]))
    for problem, argv in checks:
        try:
            res = subprocess.run(argv, capture_output=True, text=True, timeout=30)
        except subprocess.TimeoutExpired:
            _remove_container(name)
            return f"{problem}: no answer after 30 s"
        if res.returncode != 0:
            lines = res.stderr.strip().splitlines()
            return f"{problem}: {lines[-1] if lines else f'exit code {res.returncode}'}"
    return None


@dataclass
class DockerSandbox:
    """Run each command in a fresh container with the workspace bind-mounted at /workspace.

    Commands run as the host user, not as the image's root. `--cap-drop ALL` takes away
    CAP_DAC_OVERRIDE, so a container root is a stranger to files the host user owns: it
    cannot read a mode-700 workspace or write to a mode-755 one. The host uid fixes both,
    and whatever the command writes stays owned by whoever owns the workspace.
    """

    workspace: Path
    image: str = DEFAULT_IMAGE
    limits: Limits = field(default_factory=Limits)
    cpus: float = 2.0
    pids_limit: int = 256
    python: str = "python"
    extra_env: dict[str, str] = field(default_factory=dict)
    name_prefix: str = "ct-c10-"
    pull_timeout_s: float = 600.0

    def resolve_cwd(self, cwd: str) -> Path:
        return _inside_workspace(self.workspace, cwd)

    def docker_argv(self, command: str, cwd: str = ".", name: str | None = None) -> list[str]:
        lim = self.limits
        root = Path(self.workspace).resolve()
        workdir = PurePosixPath("/workspace") / self.resolve_cwd(cwd).relative_to(root)
        argv = ["docker", "run", "--rm", "-i",
                "--name", name or f"{self.name_prefix}{uuid.uuid4().hex[:8]}",
                "--user", f"{os.getuid()}:{os.getgid()}",
                "--network", "bridge" if lim.network else "none",
                "--cpus", str(self.cpus), "--pids-limit", str(self.pids_limit),
                "--security-opt", "no-new-privileges", "--cap-drop", "ALL",
                "-v", f"{root}:/workspace:rw",
                "-w", str(workdir),
                "-e", "HOME=/workspace", "-e", "PYTHONDONTWRITEBYTECODE=1", "-e", "PYTHONUNBUFFERED=1"]
        for key, value in self.extra_env.items():
            argv += ["-e", f"{key}={value}"]
        if lim.memory_mb:
            argv += ["--memory", f"{lim.memory_mb}m", "--memory-swap", f"{lim.memory_mb}m"]
        if lim.file_size_mb:
            argv += ["--ulimit", f"fsize={lim.file_size_mb * 2**20}"]
        if lim.open_files:
            argv += ["--ulimit", f"nofile={lim.open_files}"]
        if lim.cpu_s:
            # A hard limit above the soft one makes a CPU kill exit 152 (SIGXCPU), not
            # 137 (SIGKILL), so `run` can read 137 as the memory limit.
            argv += ["--ulimit", f"cpu={lim.cpu_s}:{lim.cpu_s + 5}"]
        return argv + [self.image, "sh", "-c", command]

    def _pull_if_missing(self) -> ExecResult | None:
        """Download a missing image first, so a slow pull cannot use up the command's timeout."""
        if subprocess.run(["docker", "image", "inspect", self.image], capture_output=True).returncode == 0:
            return None
        res = run_process(["docker", "pull", self.image], Path(self.workspace), dict(os.environ),
                          timeout_s=self.pull_timeout_s, capture_bytes=self.limits.capture_bytes)
        return None if res.ok else res

    def run(self, command: str, timeout: float | None = None, cwd: str = ".") -> ExecResult:
        if not self.resolve_cwd(cwd).is_dir():
            raise ValueError(f"cwd {cwd!r} is not a directory")  # docker would create it, owned by root
        if failed_pull := self._pull_if_missing():
            return failed_pull
        name = f"{self.name_prefix}{uuid.uuid4().hex[:8]}"
        # Killing the docker CLI does not stop the container, so the kill hook removes it.
        res = run_process(self.docker_argv(command, cwd, name), Path(self.workspace),
                          dict(os.environ), timeout_s=timeout or self.limits.timeout_s,
                          memory_mb=None,  # the cgroup enforces memory inside docker
                          capture_bytes=self.limits.capture_bytes, label=command,
                          on_kill=lambda: _remove_container(name))
        # 137 is 128 + SIGKILL. run_process reports its own kills as exit_code None, so this
        # one came from the cgroup OOM killer. `--rm` already deleted the OOMKilled record.
        if res.exit_code == 137 and self.limits.memory_mb:
            res.killed_reason = "memory"
        return res"""Repository search: text search (ripgrep, git grep, or pure Python), files, and symbols.

Text search answers "where does this string appear". The symbol index answers
"where is this function defined, and who uses it", which is what a model usually
means. Both are cheap enough to run on every turn.
"""

from __future__ import annotations

import ast
import fnmatch
import re
import shutil
import subprocess
from dataclasses import dataclass, field
from pathlib import Path

from .fs_tools import IGNORED_DIRS, resolve
from .permissions import Risk
from .tools import ToolContext, ToolError, tool


@dataclass
class Match:
    path: str
    line: int
    text: str


def iter_files(root: Path, glob: str | None = None) -> list[Path]:
    """The file index: every non-ignored file under root, sorted for stable output."""
    out = []
    for p in sorted(root.rglob("*")):
        rel = p.relative_to(root)
        if not p.is_file() or IGNORED_DIRS & set(rel.parts) or p.suffix in (".pyc", ".so"):
            continue
        if glob and not (fnmatch.fnmatch(str(rel), glob) or fnmatch.fnmatch(p.name, glob)):
            continue
        out.append(p)
    return out


def _parse_lines(stdout: str) -> list[Match]:
    out = []
    for line in stdout.splitlines():
        parts = line.split(":", 2)
        if len(parts) == 3 and parts[1].isdigit():
            out.append(Match(parts[0].removeprefix("./"), int(parts[1]), parts[2]))
    return out


def search_ripgrep(root: Path, pattern: str, glob: str | None = None) -> list[Match]:
    cmd = ["rg", "--line-number", "--no-heading", "--color", "never", "-e", pattern]
    if glob:
        cmd += ["-g", glob]
    res = subprocess.run(cmd + ["."], cwd=root, capture_output=True, text=True, timeout=30)
    if res.returncode > 1:
        raise ToolError(res.stderr.strip() or "ripgrep failed")
    return _parse_lines(res.stdout)


def search_gitgrep(root: Path, pattern: str, glob: str | None = None) -> list[Match]:
    cmd = ["git", "grep", "-n", "-I", "-E", "--untracked", "-e", pattern, "--"]
    cmd += [glob] if glob else ["."]
    res = subprocess.run(cmd, cwd=root, capture_output=True, text=True, timeout=30)
    if res.returncode > 1:
        raise ToolError(res.stderr.strip() or "git grep failed")
    return _parse_lines(res.stdout)


def search_python(root: Path, pattern: str, glob: str | None = None) -> list[Match]:
    """The reference implementation: slow, dependency-free, obviously correct."""
    try:
        rx = re.compile(pattern)
    except re.error as e:
        raise ToolError(f"invalid regex {pattern!r}: {e}") from None
    out = []
    for p in iter_files(root, glob):
        try:
            text = p.read_text()
        except (UnicodeDecodeError, OSError):
            continue  # binary file
        for i, line in enumerate(text.splitlines(), 1):
            if rx.search(line):
                out.append(Match(str(p.relative_to(root)), i, line))
    return out


def pick_backend(root: Path) -> str:
    if shutil.which("rg"):
        return "ripgrep"
    if shutil.which("git") and (root / ".git").exists():
        return "git-grep"
    return "python"


BACKENDS = {"ripgrep": search_ripgrep, "git-grep": search_gitgrep, "python": search_python}


@tool(risk=Risk.READ)
def search(ctx: ToolContext, pattern: str, glob: str | None = None, max_results: int = 50) -> str:
    """Search file contents with a regular expression; returns path:line: text matches.

    Args:
        pattern: Regular expression, for example "def mean" or "TODO|FIXME".
        glob: Optional file filter, for example "*.py" or "tests/*".
        max_results: Maximum number of matching lines to return.
    """
    root = Path(ctx.workspace).resolve()
    matches = BACKENDS[pick_backend(root)](root, pattern, glob)
    if not matches:
        return f"no matches for {pattern!r}"
    shown = [f"{m.path}:{m.line}: {m.text.strip()[:200]}" for m in matches[:max_results]]
    if len(matches) > max_results:
        shown.append(f"[{len(matches) - max_results} more matches; narrow the pattern or glob]")
    return "\n".join(shown)


@tool(risk=Risk.READ)
def find_files(ctx: ToolContext, glob: str) -> str:
    """List files whose path or name matches a glob, for example "*.py" or "tests/test_*".

    Args:
        glob: Shell-style pattern matched against the relative path and the file name.
    """
    root = Path(ctx.workspace).resolve()
    files = [str(p.relative_to(root)) for p in iter_files(root, glob)]
    return "\n".join(files[:200]) or f"no files match {glob!r}"


# ---------------------------------------------------------------- symbol index

@dataclass
class Symbol:
    name: str          # qualified, e.g. "Stats.mean"
    kind: str          # "class" | "function" | "method"
    path: str
    line: int
    signature: str


@dataclass
class FileSymbols:
    path: str
    imports: list[str] = field(default_factory=list)
    symbols: list[Symbol] = field(default_factory=list)
    names_used: set[str] = field(default_factory=set)


def signature(node: ast.FunctionDef | ast.AsyncFunctionDef) -> str:
    """`def name(args) -> ret` without the body, as the model would want to read it."""
    args = ast.unparse(node.args)
    ret = f" -> {ast.unparse(node.returns)}" if node.returns else ""
    return f"def {node.name}({args}){ret}"


def index_file(path: Path, root: Path) -> FileSymbols:
    rel = str(path.relative_to(root))
    fs = FileSymbols(rel)
    try:
        tree = ast.parse(path.read_text(errors="replace"))
    except SyntaxError:
        return fs
    for node in tree.body:
        if isinstance(node, ast.Import):
            fs.imports += [a.name for a in node.names]
        elif isinstance(node, ast.ImportFrom):
            fs.imports.append("." * node.level + (node.module or ""))
        elif isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            fs.symbols.append(Symbol(node.name, "function", rel, node.lineno, signature(node)))
        elif isinstance(node, ast.ClassDef):
            bases = ", ".join(ast.unparse(b) for b in node.bases)
            fs.symbols.append(Symbol(node.name, "class", rel, node.lineno,
                                     f"class {node.name}({bases})" if bases else f"class {node.name}"))
            for item in node.body:
                if isinstance(item, (ast.FunctionDef, ast.AsyncFunctionDef)):
                    fs.symbols.append(Symbol(f"{node.name}.{item.name}", "method", rel,
                                             item.lineno, signature(item)))
    for n in ast.walk(tree):
        if isinstance(n, ast.Name):
            fs.names_used.add(n.id)
        elif isinstance(n, ast.Attribute):
            fs.names_used.add(n.attr)
    return fs


class SymbolIndex:
    """Definitions and cross-file references for every Python file in the workspace."""

    def __init__(self, root: Path):
        self.root = Path(root).resolve()
        self.files = {fs.path: fs for fs in
                      (index_file(p, self.root) for p in iter_files(self.root, "*.py"))}

    def definitions(self, name: str) -> list[Symbol]:
        return [s for fs in self.files.values() for s in fs.symbols
                if s.name == name or s.name.split(".")[-1] == name]

    def referencing_files(self, name: str) -> list[str]:
        short = name.split(".")[-1]
        return [p for p, fs in self.files.items() if short in fs.names_used]


@tool(risk=Risk.READ)
def find_symbol(ctx: ToolContext, name: str) -> str:
    """Find where a class, function or method is defined and which files use it.

    Args:
        name: Symbol name, for example "mean" or "Stats.mean".
    """
    idx = SymbolIndex(resolve(ctx, "."))
    defs = idx.definitions(name)
    if not defs:
        return f"no definition of {name!r} found"
    lines = [f"{s.path}:{s.line}: {s.signature}" for s in defs]
    users = idx.referencing_files(name)
    lines.append("used in: " + (", ".join(users) if users else "(no other references)"))
    return "\n".join(lines)"""The shell tool: run a command in the sandbox and report what happened, compactly.

The model needs four facts from a command: did it finish, the exit code, what went
to stdout, what went to stderr. Everything else (timing, byte counts, truncation)
is reported in one footer line so it never crowds the actual output.
"""

from __future__ import annotations

from pathlib import Path

from .permissions import classify_command
from .sandbox import ExecResult
from .tools import ToolContext, ToolError, ToolOutput, tool
from .truncation import truncate_output

_spill_counter = 0


def format_exec(res: ExecResult, workspace: Path | None = None, max_lines: int = 120) -> str:
    """Render an ExecResult for the model, truncating each stream separately."""
    global _spill_counter
    parts = []
    if res.timed_out:
        parts.append(f"TIMED OUT after {res.duration_s:.1f}s; the process group was killed.")
    elif res.killed_reason == "memory":
        parts.append("KILLED: memory limit exceeded; the process group was killed.")
    parts.append(f"exit code: {res.exit_code}")
    for name, text in (("stdout", res.stdout), ("stderr", res.stderr)):
        if not text.strip():
            continue
        spill = name_rel = None
        if workspace is not None and len(text.splitlines()) > max_lines:
            _spill_counter += 1
            name_rel = f".harness/outputs/{_spill_counter:03d}-{name}.txt"
            spill = Path(workspace) / name_rel
        t = truncate_output(text, max_lines=max_lines, spill_path=spill, spill_name=name_rel)
        parts.append(f"--- {name} ---\n{t.text}")
    parts.append(f"[{res.duration_s:.2f}s, {res.stdout_bytes} B stdout, {res.stderr_bytes} B stderr]")
    return "\n".join(parts)


@tool(risk=lambda args: classify_command(args.get("command", "")))
def run_command(ctx: ToolContext, command: str, timeout: int = 60, cwd: str = ".") -> ToolOutput:
    """Run a shell command in the workspace sandbox and return exit code, stdout and stderr.

    Args:
        command: The shell command line, for example "python -m pytest -x -q".
        timeout: Seconds before the whole process group is killed.
        cwd: Working directory relative to the workspace root.
    """
    if ctx.sandbox is None:
        raise ToolError("no sandbox configured for shell commands")
    try:
        res = ctx.sandbox.run(command, timeout=timeout, cwd=cwd)
    except ValueError as e:  # cwd escaping the workspace
        raise ToolError(str(e)) from None
    return ToolOutput(format_exec(res, ctx.workspace), is_error=not res.ok,
                      data={"exit_code": res.exit_code, "timed_out": res.timed_out,
                            "duration_s": round(res.duration_s, 3)})"""A cheap, deterministic token estimate for budgeting context.

Real tokenizers differ by model, and calling one on every context build is slow.
For budgets we only need a stable estimate. Splitting into words and single
punctuation marks lands close to BPE counts on English and code, and overcounts
JSON (scripts/show_schemas.py measures all three against a real tokenizer). The HF
client reports exact counts in its usage numbers, so the trace shows both.
"""

from __future__ import annotations

import re

_PIECES = re.compile(r"\w+|[^\w\s]")


def count_tokens(text: str) -> int:
    """Estimated token count. Long words count as several tokens, as in BPE."""
    return sum(1 + len(p) // 8 for p in _PIECES.findall(text))


def count_message_tokens(messages: list[dict]) -> int:
    """Tokens for a chat: content, tool-call arguments and ~4 tokens of framing per message."""
    total = 0
    for m in messages:
        total += 4 + count_tokens(m.get("content") or "")
        for c in m.get("tool_calls", []):
            total += count_tokens(c["function"]["name"]) + count_tokens(str(c["function"]["arguments"]))
    return total"""The tool registry: Python functions in, JSON schemas and validated calls out.

    @tool(risk=Risk.READ)
    def read_file(ctx: ToolContext, path: str, start: int = 1, end: int | None = None) -> str:
        '''Read a text file with line numbers.

        Args:
            path: File path relative to the workspace root.
            start: First line to show (1-based).
            end: Last line to show; omit for the end of the file.
        '''

The schema is generated from the signature and the docstring, so the description
the model sees can never drift from the function that runs.
"""

from __future__ import annotations

import enum
import inspect
import re
import types
import typing
from dataclasses import dataclass, field
from typing import Any, Callable, Literal, Union, get_args, get_origin

from .messages import ToolCall
from .permissions import Risk


@dataclass
class ToolOutput:
    """What a tool hands back. `kind` lets the event log emit Patch / TestResult events."""

    content: str
    is_error: bool = False
    kind: str | None = None
    data: dict[str, Any] = field(default_factory=dict)


class ToolError(Exception):
    """Raise inside a tool for an expected failure; the message goes to the model verbatim."""


@dataclass
class ToolContext:
    """Injected into any tool parameter annotated `ToolContext`; never shown to the model."""

    workspace: Any                      # pathlib.Path of the workspace root
    sandbox: Any = None                 # harness.sandbox.Sandbox used for commands
    files: Any = None                   # harness.fs_tools.FileTracker (read-before-write)
    plan: Any = None                    # harness.planning.Plan
    extras: dict[str, Any] = field(default_factory=dict)


# ---------------------------------------------------------------- schema generation

_PRIMITIVES: dict[Any, dict[str, Any]] = {
    str: {"type": "string"}, int: {"type": "integer"}, float: {"type": "number"},
    bool: {"type": "boolean"}, dict: {"type": "object"}, list: {"type": "array"},
}


def type_to_schema(tp: Any) -> dict[str, Any]:
    """Translate one type hint into a JSON-schema fragment."""
    if tp in _PRIMITIVES:
        return dict(_PRIMITIVES[tp])
    if inspect.isclass(tp) and issubclass(tp, enum.Enum):
        return {"type": "string", "enum": [m.value for m in tp]}
    origin, args = get_origin(tp), get_args(tp)
    if origin is Literal:
        kinds = {type(a) for a in args}
        base = type_to_schema(kinds.pop()) if len(kinds) == 1 else {}
        return {**base, "enum": list(args)}
    if origin in (Union, types.UnionType):
        non_null = [a for a in args if a is not type(None)]
        if len(non_null) == 1:            # Optional[X]: nullability is expressed by "not required"
            return type_to_schema(non_null[0])
        return {"anyOf": [type_to_schema(a) for a in non_null]}
    if origin in (list, tuple, set, frozenset):
        return {"type": "array", "items": type_to_schema(args[0])} if args else {"type": "array"}
    if origin is dict:
        return {"type": "object"}
    raise TypeError(f"no JSON schema for type hint {tp!r}")


def parse_docstring(doc: str | None) -> tuple[str, dict[str, str]]:
    """Split a Google-style docstring into (summary, {param: description})."""
    if not doc:
        return "", {}
    doc = inspect.cleandoc(doc)
    head, _, rest = doc.partition("\nArgs:\n")
    summary = " ".join(head.strip().split("\n\n")[0].split())
    params: dict[str, str] = {}
    current = None
    for line in rest.splitlines():
        if re.match(r"^\S", line):          # a dedented line ends the Args block
            break
        m = re.match(r"^\s+(\w+)(?:\s*\(.*?\))?:\s*(.*)$", line)
        if m:
            current = m.group(1)
            params[current] = m.group(2).strip()
        elif current and line.strip():
            params[current] += " " + line.strip()
    return summary, params


@dataclass
class Tool:
    name: str
    fn: Callable[..., Any]
    description: str
    parameters: dict[str, Any]          # JSON schema of the arguments object
    risk: Risk | Callable[[dict], Risk]
    context_param: str | None = None    # parameter that receives the ToolContext

    def schema(self) -> dict[str, Any]:
        """OpenAI / Hugging Face function-tool format."""
        return {"type": "function",
                "function": {"name": self.name, "description": self.description,
                             "parameters": self.parameters}}

    def risk_for(self, arguments: dict) -> Risk:
        return self.risk(arguments) if callable(self.risk) else self.risk


def build_tool(fn: Callable[..., Any], name: str | None = None,
               risk: Risk | Callable[[dict], Risk] = Risk.READ) -> Tool:
    """Inspect `fn` and build its Tool, including the JSON schema."""
    hints = typing.get_type_hints(fn)
    summary, param_docs = parse_docstring(fn.__doc__)
    props: dict[str, Any] = {}
    required: list[str] = []
    context_param = None
    for pname, p in inspect.signature(fn).parameters.items():
        hint = hints.get(pname, str)
        if hint is ToolContext:
            context_param = pname
            continue
        prop = type_to_schema(hint)
        if pname in param_docs:
            prop["description"] = param_docs[pname]
        if p.default is inspect.Parameter.empty:
            required.append(pname)
        elif p.default is not None:
            prop["default"] = p.default.value if isinstance(p.default, enum.Enum) else p.default
        props[pname] = prop
    params = {"type": "object", "properties": props, "required": required,
              "additionalProperties": False}
    return Tool(name or fn.__name__, fn, summary, params, risk, context_param)


def tool(fn: Callable[..., Any] | None = None, *, name: str | None = None,
         risk: Risk | Callable[[dict], Risk] = Risk.READ):
    """Decorator that attaches a Tool to a function (`fn.__tool__`). Works with or without ()."""
    def wrap(f: Callable[..., Any]) -> Callable[..., Any]:
        f.__tool__ = build_tool(f, name=name, risk=risk)  # type: ignore[attr-defined]
        return f
    return wrap(fn) if fn is not None else wrap


# ---------------------------------------------------------------- validation

_JSON_TYPES: dict[str, tuple[type, ...]] = {
    "string": (str,), "integer": (int,), "number": (int, float),
    "boolean": (bool,), "object": (dict,), "array": (list,),
}


def _coerce(value: Any, schema: dict[str, Any]) -> Any:
    """Small models often quote numbers ("12") or booleans ("true"). Accept those."""
    t = schema.get("type")
    if isinstance(value, str):
        if t == "integer" and re.fullmatch(r"-?\d+", value.strip()):
            return int(value)
        if t == "number" and re.fullmatch(r"-?\d+(\.\d*)?", value.strip()):
            return float(value)
        if t == "boolean" and value.lower() in ("true", "false"):
            return value.lower() == "true"
    return value


def check_value(value: Any, schema: dict[str, Any], where: str) -> list[str]:
    """Errors for one value against a schema fragment (the subset our generator emits)."""
    if "anyOf" in schema:
        if any(not check_value(value, s, where) for s in schema["anyOf"]):
            return []
        return [f"{where}: {value!r} matches none of the allowed types"]
    errors: list[str] = []
    t = schema.get("type")
    if t is not None:
        ok = isinstance(value, _JSON_TYPES[t]) and not (t in ("integer", "number") and isinstance(value, bool))
        if not ok:
            return [f"{where}: expected {t}, got {type(value).__name__} {value!r}"]
    if "enum" in schema and value not in schema["enum"]:
        errors.append(f"{where}: {value!r} is not one of {schema['enum']}")
    if t == "array" and "items" in schema:
        for i, item in enumerate(value):
            errors += check_value(item, schema["items"], f"{where}[{i}]")
    return errors


# ---------------------------------------------------------------- registry

class ToolRegistry:
    """Holds the tools the model may call; validates and executes calls."""

    def __init__(self, tools: list[Callable[..., Any] | Tool] | None = None, coerce: bool = True):
        self._tools: dict[str, Tool] = {}
        self.coerce = coerce
        for t in tools or []:
            self.register(t)

    def register(self, fn_or_tool: Callable[..., Any] | Tool) -> Tool:
        t = fn_or_tool if isinstance(fn_or_tool, Tool) else getattr(fn_or_tool, "__tool__", None)
        if t is None:
            t = build_tool(fn_or_tool)  # plain function: register with default READ risk
        if t.name in self._tools:
            raise ValueError(f"duplicate tool name {t.name!r}")
        self._tools[t.name] = t
        return t

    def __contains__(self, name: str) -> bool:
        return name in self._tools

    def __getitem__(self, name: str) -> Tool:
        return self._tools[name]

    @property
    def names(self) -> list[str]:
        return list(self._tools)

    def schemas(self) -> list[dict[str, Any]]:
        return [t.schema() for t in self._tools.values()]

    def validate(self, call: ToolCall) -> list[str]:
        """Return a list of human-readable problems; empty means the call may run.

        Coerced values are written back into `call.arguments`.
        """
        if call.name not in self._tools:
            return [f"unknown tool {call.name!r}; available tools: {', '.join(self.names)}"]
        if not isinstance(call.arguments, dict):
            return [f"arguments must be a JSON object, got {type(call.arguments).__name__}"]
        params = self._tools[call.name].parameters
        props = params["properties"]
        errors = [f"missing required argument {r!r}" for r in params["required"] if r not in call.arguments]
        for key, value in list(call.arguments.items()):
            if key not in props:
                errors.append(f"unexpected argument {key!r}; allowed: {', '.join(props) or 'none'}")
                continue
            if self.coerce:
                value = call.arguments[key] = _coerce(value, props[key])
            errors += check_value(value, props[key], key)
        return errors

    def execute(self, call: ToolCall, ctx: ToolContext | None = None) -> ToolOutput:
        """Run a validated call. Exceptions become error outputs, never crashes."""
        t = self._tools[call.name]
        kwargs = dict(call.arguments)
        if t.context_param:
            kwargs[t.context_param] = ctx
        try:
            out = t.fn(**kwargs)
        except ToolError as e:
            return ToolOutput(f"Error: {e}", is_error=True)
        except Exception as e:  # a tool bug must not kill the loop; the model sees a short report
            return ToolOutput(f"Error: {type(e).__name__}: {e}", is_error=True)
        return out if isinstance(out, ToolOutput) else ToolOutput(str(out))"""The default coding toolset, and smaller presets for small models.

Every tool schema costs context on every turn. A 0.5B model with twenty tools in
its prompt spends most of its attention on the tool list, so presets matter.
"""

from __future__ import annotations

from . import editing, fs_tools, git_tools, planning, repomap, search, shell, verify
from .tools import ToolRegistry

ALL_TOOLS = [
    fs_tools.read_file, fs_tools.list_dir, fs_tools.write_file,
    editing.edit_file, editing.apply_patch,
    search.search, search.find_files, search.find_symbol, repomap.repo_map,
    shell.run_command,
    verify.run_tests, verify.run_linter, verify.run_typecheck, verify.build,
    planning.update_plan,
    git_tools.git_status, git_tools.git_diff, git_tools.git_log,
    git_tools.checkpoint, git_tools.revert_to_checkpoint,
]

PRESETS = {
    "full": [t.__name__ for t in ALL_TOOLS],
    "minimal": ["read_file", "edit_file", "search", "run_tests"],
    "small-model": ["list_dir", "read_file", "edit_file", "search", "run_tests"],
}


def coding_tools(preset: str = "full") -> ToolRegistry:
    """A fresh registry with the named preset of tools."""
    wanted = set(PRESETS[preset])
    return ToolRegistry([t for t in ALL_TOOLS if t.__name__ in wanted])"""Tracing: where the time, the tokens and the failures went.

One Span per model call and per tool call. The summary answers the questions you
ask after a bad run: how many calls, how many tokens, which tool was slow, how
many retries, how many failures.
"""

from __future__ import annotations

import time
from collections import defaultdict
from contextlib import contextmanager
from dataclasses import asdict, dataclass
from typing import Iterator


@dataclass
class Span:
    kind: str                 # "model" | "tool"
    name: str
    step: int
    duration_s: float = 0.0
    ok: bool = True
    prompt_tokens: int = 0
    completion_tokens: int = 0
    retries: int = 0
    error: str | None = None


class Tracer:
    def __init__(self) -> None:
        self.spans: list[Span] = []

    @contextmanager
    def span(self, kind: str, name: str, step: int) -> Iterator[Span]:
        s = Span(kind, name, step)
        t0 = time.perf_counter()
        try:
            yield s
        except Exception as e:
            s.ok, s.error = False, f"{type(e).__name__}: {e}"
            raise
        finally:
            s.duration_s = time.perf_counter() - t0
            self.spans.append(s)

    def summary(self) -> dict:
        model = [s for s in self.spans if s.kind == "model"]
        tools = [s for s in self.spans if s.kind == "tool"]
        by_tool: dict[str, list[Span]] = defaultdict(list)
        for s in tools:
            by_tool[s.name].append(s)
        return {
            "model_calls": len(model),
            "tool_calls": len(tools),
            "prompt_tokens": sum(s.prompt_tokens for s in model),
            "completion_tokens": sum(s.completion_tokens for s in model),
            "model_latency_s": round(sum(s.duration_s for s in model), 3),
            "tool_latency_s": round(sum(s.duration_s for s in tools), 3),
            "retries": sum(s.retries for s in self.spans),
            "failures": sum(not s.ok for s in self.spans),
            "by_tool": {k: {"calls": len(v), "failures": sum(not s.ok for s in v),
                            "latency_s": round(sum(s.duration_s for s in v), 3)}
                        for k, v in sorted(by_tool.items())},
        }

    def table(self) -> str:
        """A plain-text report for terminals and READMEs."""
        s = self.summary()
        rows = [f"model calls     {s['model_calls']:>6}   latency {s['model_latency_s']:>8.3f}s",
                f"tool calls      {s['tool_calls']:>6}   latency {s['tool_latency_s']:>8.3f}s",
                f"prompt tokens   {s['prompt_tokens']:>6}   completion tokens {s['completion_tokens']}",
                f"retries         {s['retries']:>6}   failures {s['failures']}",
                "", f"{'tool':<22}{'calls':>6}{'fail':>6}{'latency':>10}"]
        rows += [f"{k:<22}{v['calls']:>6}{v['failures']:>6}{v['latency_s']:>9.3f}s"
                 for k, v in s["by_tool"].items()]
        return "\n".join(rows)

    def to_list(self) -> list[dict]:
        return [asdict(s) for s in self.spans]"""Observation policies for outputs that are too big to show the model.

A test run can print 50,000 lines. Pasting that into the context costs money,
pushes the task out of view, and buries the one line that matters. The policy:

1. keep the head (how the command started) and the tail (how it ended),
2. rescue error-looking lines from the middle, with a line of context,
3. clip absurdly long lines (minified files, progress bars),
4. say exactly what was dropped, and where the full text lives.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path

ERROR_PATTERNS = re.compile(
    r"(Traceback|Error\b|error:|FAILED|FAIL:|assert|Exception|panic|fatal|"
    r"E\s{3}|\bfailed\b|^>\s)", re.I)


@dataclass
class Truncated:
    text: str
    total_lines: int
    shown_lines: int
    rescued_lines: int
    truncated: bool


def head_only(text: str, max_lines: int) -> str:
    """The naive policy, kept for comparison: what most quick harnesses do."""
    lines = text.splitlines()
    if len(lines) <= max_lines:
        return text
    return "\n".join(lines[:max_lines]) + f"\n... [{len(lines) - max_lines} more lines]"


def truncate_output(text: str, max_lines: int = 120, max_line_chars: int = 400,
                    head: int = 30, tail: int = 50, max_rescued: int = 30,
                    spill_path: Path | None = None, spill_name: str | None = None) -> Truncated:
    """Head + tail + rescued error lines. `max_lines` bounds the shown line count.

    If `spill_path` is given, `text` is written there and the footer tells the model to
    read `spill_name` (the workspace-relative path) for the rest. If capture already lost
    bytes before `text` was made, the footer and the spill file both say how many.
    """
    lines = [ln if len(ln) <= max_line_chars else ln[:max_line_chars] + f" ...[{len(ln) - max_line_chars} chars]"
             for ln in text.splitlines()]
    n = len(lines)
    if n <= max_lines:
        return Truncated("\n".join(lines), n, n, 0, truncated=False)

    head, tail = min(head, max_lines // 3), min(tail, max_lines // 2)
    keep = set(range(head)) | set(range(n - tail, n))
    rescued = 0
    budget = min(max_rescued, max_lines - len(keep))
    for i in range(head, n - tail):
        if rescued >= budget:
            break
        if ERROR_PATTERNS.search(lines[i]):
            for j in (i - 1, i, i + 1):
                if head <= j < n - tail and j not in keep and rescued < budget:
                    keep.add(j)
                    rescued += 1

    out: list[str] = []
    prev = -1
    for i in sorted(keep):
        if i != prev + 1:
            out.append(f"... [{i - prev - 1} lines omitted] ...")
        out.append(lines[i])
        prev = i
    dropped = capture_dropped_bytes(text)
    lost = f"; {dropped} bytes were dropped from the middle during capture and are lost" if dropped else ""
    if spill_path is not None:
        spill_path.parent.mkdir(parents=True, exist_ok=True)
        spill_path.write_text(f"[incomplete: {dropped} bytes were dropped during capture]\n{text}" if dropped else text)
        count, saved = ("kept", "kept") if dropped else ("total", "full")
        name = spill_name or spill_path.name
        out.append(f"[output truncated: {n} lines {count}{lost}; {saved} text saved to {name}, "
                   f"read it with read_file if you need more]")
    else:
        out.append(f"[output truncated: showing {len(keep)} of {n} lines{lost}]")
    return Truncated("\n".join(out), n, len(keep), rescued, truncated=True)


_NOT_CAPTURED = re.compile(r"^\.\.\. \[(\d+) bytes not captured\] \.\.\.$", re.M)


def capture_dropped_bytes(text: str) -> int:
    """Bytes the sandbox's `_Capture` threw away before `text` existed, read from its marker line."""
    return sum(int(n) for n in _NOT_CAPTURED.findall(text))"""Verification tools: tests, lint, type check, build. One normalised result shape for all.

Different tools print failures in different dialects. The model should not have to
learn four dialects to answer one question: what is broken, and where. So every
check returns a CheckResult with the same fields, and renders it the same way.
"""

from __future__ import annotations

import ast
import re
import shlex
from dataclasses import asdict, dataclass, field
from pathlib import Path

from .fs_tools import IGNORED_DIRS, resolve
from .permissions import Risk
from .sandbox import ExecResult
from .tools import ToolContext, ToolError, ToolOutput, tool
from .truncation import truncate_output


@dataclass
class Diagnostic:
    file: str
    line: int | None
    code: str            # test id for tests, rule code for linters
    message: str


@dataclass
class CheckResult:
    check: str           # "tests" | "lint" | "typecheck" | "build"
    status: str          # "pass" | "fail" | "error" | "timeout" | "unavailable"
    passed: int = 0
    failed: int = 0
    errors: int = 0
    skipped: int = 0
    diagnostics: list[Diagnostic] = field(default_factory=list)
    details: str = ""    # trimmed raw output (tracebacks) for context
    duration_s: float = 0.0
    command: str = ""

    @property
    def ok(self) -> bool:
        return self.status == "pass"

    def render(self, max_diagnostics: int = 20) -> str:
        counts = ", ".join(f"{v} {k}" for k, v in
                           (("passed", self.passed), ("failed", self.failed),
                            ("errors", self.errors), ("skipped", self.skipped)) if v)
        lines = [f"{self.check}: {self.status.upper()}" + (f" ({counts})" if counts else "")
                 + f" in {self.duration_s:.2f}s"]
        for d in self.diagnostics[:max_diagnostics]:
            loc = f"{d.file}:{d.line}" if d.line else d.file
            lines.append(f"  {loc} [{d.code}] {d.message}")
        if len(self.diagnostics) > max_diagnostics:
            lines.append(f"  ... {len(self.diagnostics) - max_diagnostics} more")
        if self.details:
            lines.append(self.details)
        return "\n".join(lines)

    def to_output(self) -> ToolOutput:
        return ToolOutput(self.render(), is_error=not self.ok, kind="test", data=asdict(self))


# ---------------------------------------------------------------- pytest

_SUMMARY_RE = re.compile(r"(\d+) (passed|failed|errors?|skipped|xfailed|xpassed|deselected)")
_SHORT_RE = re.compile(r"^(FAILED|ERROR) (\S+?)(?:::(\S+))?(?: - (.*))?$")
_LOCATION_RE = re.compile(r"^(\S+\.py):(\d+): in (\w+)", re.M)


def parse_pytest(res: ExecResult) -> CheckResult:
    out = res.stdout + "\n" + res.stderr
    r = CheckResult("tests", "pass", duration_s=res.duration_s, command=res.command)
    tail = "\n".join(out.strip().splitlines()[-3:])
    for n, kind in _SUMMARY_RE.findall(tail):
        n = int(n)
        if kind == "passed":
            r.passed = n
        elif kind == "failed":
            r.failed = n
        elif kind.startswith("error"):
            r.errors = n
        elif kind == "skipped":
            r.skipped = n
    # "tests/test_x.py:15: in test_name" lines inside each failure section
    locations = {name: (f, int(ln)) for f, ln, name in _LOCATION_RE.findall(out)}
    for line in out.splitlines():
        m = _SHORT_RE.match(line.strip())
        if m:
            kind, file, test, msg = m.groups()
            lineno = locations.get((test or "").split("[")[0], (file, None))[1]
            r.diagnostics.append(Diagnostic(file, lineno, test or kind.lower(), msg or kind))
    if res.timed_out:
        r.status = "timeout"
    elif res.exit_code == 0:
        r.status = "pass"
    elif res.exit_code == 1:
        r.status = "fail"
    elif res.exit_code == 5:
        r.status = "error"
        r.details = "no tests were collected"
    else:
        r.status = "error"
    if r.status != "pass":
        # Keep the "E   ..." assertion lines and locations; drop the passing noise.
        r.details = r.details or truncate_output(_failure_section(out), max_lines=60).text
    return r


def _failure_section(out: str) -> str:
    """The part of pytest output between the FAILURES banner and the short summary."""
    m = re.search(r"^=+ (FAILURES|ERRORS) =+$", out, re.M)
    end = re.search(r"^=+ short test summary info =+$", out, re.M)
    if not m:
        return out.strip()
    return out[m.start(): end.start() if end else len(out)].strip()


@tool(risk=Risk.WORKSPACE_WRITE)
def run_tests(ctx: ToolContext, target: str = "", timeout: int = 120) -> ToolOutput:
    """Run the test suite (pytest) and return a normalised pass/fail summary.

    Args:
        target: Optional test path or node id, for example "tests/test_stats.py::test_mean".
        timeout: Seconds before the test run is killed.
    """
    if ctx.sandbox is None:
        raise ToolError("no sandbox configured")
    cmd = f"{shlex.quote(ctx.sandbox.python)} -m pytest -q -rfE --tb=short -p no:cacheprovider"
    if target:
        cmd += " " + shlex.quote(target)
    res = ctx.sandbox.run(cmd, timeout=timeout)
    if "No module named pytest" in res.stderr:  # not a test failure: nothing ran
        return CheckResult("tests", "unavailable", details="pytest is not installed in this sandbox",
                           duration_s=res.duration_s, command=res.command).to_output()
    return parse_pytest(res).to_output()


# ---------------------------------------------------------------- lint

_CONCISE_RE = re.compile(r"^(.+?):(\d+):(?:\d+:)? ([A-Z]+\d+) (.*)$")


def builtin_lint(root: Path) -> list[Diagnostic]:
    """A tiny pyflakes: syntax errors (E999) and unused imports (F401). No dependencies."""
    diags: list[Diagnostic] = []
    for path in sorted(root.rglob("*.py")):
        if IGNORED_DIRS & set(path.relative_to(root).parts):
            continue
        rel = str(path.relative_to(root))
        src = path.read_text(errors="replace")
        try:
            tree = ast.parse(src, rel)
        except SyntaxError as e:
            diags.append(Diagnostic(rel, e.lineno, "E999", f"SyntaxError: {e.msg}"))
            continue
        imported: dict[str, int] = {}
        for node in ast.walk(tree):
            if isinstance(node, (ast.Import, ast.ImportFrom)):
                for a in node.names:
                    name = (a.asname or a.name).split(".")[0]
                    if name != "*":
                        imported[name] = node.lineno
        used = {n.id for n in ast.walk(tree) if isinstance(n, ast.Name)}
        used |= {n.value.id for n in ast.walk(tree)
                 if isinstance(n, ast.Attribute) and isinstance(n.value, ast.Name)}
        exported = set()
        for node in ast.walk(tree):  # names listed in __all__ count as used
            if isinstance(node, ast.Assign) and any(getattr(t, "id", "") == "__all__" for t in node.targets):
                exported |= {e.value for e in getattr(node.value, "elts", []) if isinstance(e, ast.Constant)}
        if path.name == "__init__.py":
            continue  # re-exports are the point of __init__
        for name, line in imported.items():
            if name not in used and name not in exported and name != "annotations":
                diags.append(Diagnostic(rel, line, "F401", f"'{name}' imported but unused"))
    return diags


@tool(risk=Risk.READ)
def run_linter(ctx: ToolContext, path: str = ".") -> ToolOutput:
    """Lint Python files (ruff if installed, otherwise a built-in checker) and list problems.

    Args:
        path: File or directory relative to the workspace root.
    """
    target = resolve(ctx, path)
    probe = ctx.sandbox.run(f"{shlex.quote(ctx.sandbox.python)} -m ruff --version", timeout=20)
    if probe.ok:
        res = ctx.sandbox.run(f"{shlex.quote(ctx.sandbox.python)} -m ruff check --output-format=concise "
                              f"{shlex.quote(path)}", timeout=60)
        diags = [Diagnostic(m[1], int(m[2]), m[3], m[4]) for m in
                 (_CONCISE_RE.match(x) for x in res.stdout.splitlines()) if m]
        r = CheckResult("lint", "pass" if res.exit_code == 0 else "fail", diagnostics=diags,
                        duration_s=res.duration_s, command=res.command)
    else:
        import time
        t0 = time.monotonic()
        root = Path(ctx.workspace).resolve()
        diags = builtin_lint(target if target.is_dir() else target.parent)
        if target.is_file():
            diags = [d for d in diags if Path(d.file).name == target.name]
        prefix = str(target.relative_to(root)) if target.is_dir() and target != root else ""
        for d in diags:
            d.file = f"{prefix}/{d.file}" if prefix else d.file
        r = CheckResult("lint", "fail" if diags else "pass", diagnostics=diags,
                        duration_s=time.monotonic() - t0, command="builtin_lint")
    r.failed = len(r.diagnostics)
    return r.to_output()


# ---------------------------------------------------------------- type check and build

_MYPY_RE = re.compile(r"^(.+?):(\d+): (error|note): (.*?)(?:\s+\[([\w-]+)\])?$")


@tool(risk=Risk.READ)
def run_typecheck(ctx: ToolContext, path: str = ".") -> ToolOutput:
    """Type-check with mypy if it is installed; reports 'unavailable' otherwise.

    Args:
        path: File or directory relative to the workspace root.
    """
    py = shlex.quote(ctx.sandbox.python)
    if not ctx.sandbox.run(f"{py} -m mypy --version", timeout=20).ok:
        return CheckResult("typecheck", "unavailable",
                           details="mypy is not installed in this sandbox").to_output()
    res = ctx.sandbox.run(f"{py} -m mypy --no-error-summary --hide-error-context "
                          f"{shlex.quote(path)}", timeout=180)
    diags = [Diagnostic(m[1], int(m[2]), m[5] or m[3], m[4]) for m in
             (_MYPY_RE.match(x) for x in res.stdout.splitlines()) if m and m[3] == "error"]
    return CheckResult("typecheck", "pass" if res.exit_code == 0 else "fail", failed=len(diags),
                       diagnostics=diags, duration_s=res.duration_s, command=res.command).to_output()


_COMPILE_RE = re.compile(r'File "(.+?)", line (\d+)')


@tool(risk=Risk.WORKSPACE_WRITE)
def build(ctx: ToolContext, path: str = ".") -> ToolOutput:
    """Byte-compile every Python file (the 'build' step for a Python project).

    Args:
        path: Directory relative to the workspace root.
    """
    resolve(ctx, path)
    res = ctx.sandbox.run(f"{shlex.quote(ctx.sandbox.python)} -m compileall -q {shlex.quote(path)}",
                          timeout=120)
    out = res.stdout + res.stderr
    diags = [Diagnostic(f, int(ln), "compile", "compile error") for f, ln in _COMPILE_RE.findall(out)]
    return CheckResult("build", "pass" if res.ok else "fail", failed=len(diags), diagnostics=diags,
                       details="" if res.ok else truncate_output(out, max_lines=40).text,
                       duration_s=res.duration_s, command=res.command).to_output()"""The context budgeter: given a token budget B, decide what the model sees.

Candidates are `Block`s, each tagged with a section, a token cost and a value. The
packer is greedy by value density (value per token), the standard relaxation of the
knapsack problem, with three additions that matter in practice:

1. required blocks (instructions, task state, the request) go in first, or packing fails loudly;
2. each section can reserve a floor and be held under a cap, so one giant tool output
   cannot starve the memories, and the memories cannot starve recent events;
3. a block that does not fit may be compressed into the room that is left instead of dropped.

The output is rendered in a fixed section order (stable text first, volatile text last),
not in score order: the order of a prompt changes how it is used and how well it caches.
"""

from __future__ import annotations

from dataclasses import dataclass, field, replace
from typing import Callable

from .tokens import count_tokens, truncate_to_tokens


@dataclass
class Block:
    section: str
    text: str
    value: float = 0.0          # usefulness estimate; required blocks ignore it
    order: float = 0.0          # position inside its section when rendered
    required: bool = False
    compressible: bool = True
    id: str = ""
    overhead: int = 0           # tokens the block costs beyond its text, e.g. chat framing


@dataclass
class Section:
    name: str
    title: str
    min_tokens: int = 0              # reserved before the global greedy pass
    max_tokens: int | None = None    # cap for the whole section


DEFAULT_SECTIONS = [
    Section("instructions", "Instructions"),
    Section("task", "Task state"),
    Section("memory", "Relevant memory", max_tokens=400),
    Section("events", "Recent events", min_tokens=60),
    Section("observation", "Latest observation", max_tokens=300),
    Section("request", "Request"),
]


class BudgetError(ValueError):
    pass


@dataclass
class Packed:
    budget: int
    blocks: list[Block]
    dropped: list[Block]
    compressed: list[str] = field(default_factory=list)   # ids of blocks that were shortened
    tokens_by_section: dict[str, int] = field(default_factory=dict)
    sections: list[Section] = field(default_factory=list)

    @property
    def total(self) -> int:
        return sum(self.tokens_by_section.values())

    def render(self) -> str:
        parts = []
        for sec in self.sections:
            body = [b.text for b in sorted((b for b in self.blocks if b.section == sec.name), key=lambda b: b.order)]
            if body:
                parts.append(f"## {sec.title}\n" + "\n".join(body))
        return "\n\n".join(parts)


Compressor = Callable[[Block, int], str]


def default_compressor(block: Block, max_tokens: int) -> str:
    """Tool output keeps its head and tail; everything else keeps its beginning."""
    keep = "both" if block.section == "observation" else "head"
    return truncate_to_tokens(block.text, max_tokens, keep=keep)


class ContextBudgeter:
    def __init__(self, sections: list[Section] | None = None, counter: Callable[[str], int] = count_tokens,
                 compressor: Compressor = default_compressor, min_compressed: int = 16) -> None:
        self.sections = sections or DEFAULT_SECTIONS
        self.by_name = {s.name: s for s in self.sections}
        self.counter = counter
        self.compressor = compressor
        self.min_compressed = min_compressed   # a fragment shorter than this is not worth its header

    def cost(self, block: Block) -> int:
        return self.counter(block.text) + 1 + block.overhead  # +1 for the joining newline

    def header_cost(self, name: str) -> int:
        return self.counter(f"## {self.by_name[name].title}") + 2

    def pack(self, blocks: list[Block], budget: int) -> Packed:
        used: dict[str, int] = {s.name: 0 for s in self.sections}
        chosen: list[Block] = []      # what goes in (compressed copies where shortened)
        taken: set[int] = set()       # id() of the original blocks already placed
        compressed: list[str] = []

        def room(sec: str, limit: int | None) -> int:
            header = 0 if used[sec] else self.header_cost(sec)
            space = budget - sum(used.values()) - header
            for cap in (self.by_name[sec].max_tokens, limit):
                if cap is not None:
                    space = min(space, cap - used[sec] - header)
            return space

        def try_add(b: Block, limit: int | None = None) -> bool:
            space = room(b.section, limit)
            if self.cost(b) <= space:
                placed = b
            elif b.compressible and space - 1 - b.overhead >= self.min_compressed:
                text = self.compressor(b, space - 1 - b.overhead)
                if not text or self.counter(text) + 1 + b.overhead > space:
                    return False
                placed = replace(b, text=text)
                compressed.append(b.id)
            else:
                return False
            used[b.section] += self.cost(placed) + (0 if used[b.section] else self.header_cost(b.section))
            chosen.append(placed)
            taken.add(id(b))
            return True

        # 1. Required blocks, in section order. If they cannot fit, no packing is valid.
        for b in sorted((b for b in blocks if b.required), key=lambda b: self._rank(b.section)):
            if not try_add(b):
                required = [x for x in blocks if x.required]
                need = sum(map(self.cost, required)) + sum(self.header_cost(n) for n in {x.section for x in required})
                raise BudgetError(f"required context needs ~{need} tokens, budget is {budget}")

        optional = sorted((b for b in blocks if not b.required), key=self._density, reverse=True)
        # 2. Section floors: each section first gets its reserved tokens from its own best blocks.
        for sec in self.sections:
            if sec.min_tokens:
                for b in optional:
                    if b.section == sec.name and id(b) not in taken:
                        try_add(b, limit=sec.min_tokens)
        # 3. Global greedy by value per token across everything left.
        for b in optional:
            if id(b) not in taken:
                try_add(b)

        dropped = [b for b in blocks if id(b) not in taken]
        return Packed(budget, chosen, dropped, compressed, {k: v for k, v in used.items() if v}, self.sections)

    def _density(self, b: Block) -> float:
        return b.value / max(1, self.cost(b))

    def _rank(self, section: str) -> int:
        return [s.name for s in self.sections].index(section)


def truncate_left(blocks: list[Block], budget: int, counter: Callable[[str], int] = count_tokens) -> list[Block]:
    """The naive baseline: concatenate in time order and keep the newest B tokens.

    This is what "just send the transcript" does once the transcript outgrows the
    window. The oldest text goes first, whatever it was, instructions included.
    """
    kept: list[Block] = []
    used = 0
    for b in sorted(blocks, key=lambda b: b.order, reverse=True):
        c = counter(b.text) + 1
        if used + c > budget:
            break
        kept.append(b)
        used += c
    return kept[::-1]"""Context compression: four ways to make text cheaper before it is dropped.

    extraction     keep the lines that carry the signal (errors, facts), drop the rest
    summarisation  replace old turns with a shorter account of them (extractive or by a model)
    dropping       remove whole blocks by priority (that is the budgeter's job)
    ordering       put the most valuable blocks where the model reads best: the edges

Each strategy loses information in a different way. Extraction loses context around
the signal. Summarisation loses detail and can lose it silently. Dropping loses whole
items. Ordering loses nothing, which is why it is applied last and always.
"""

from __future__ import annotations

import re
from typing import Callable, Sequence, TypeVar

from .budget import Block
from .semantic import RuleFactExtractor
from .tokens import count_tokens, truncate_to_tokens

T = TypeVar("T")

SIGNAL_RE = re.compile(r"(error|exception|fail|failed|assert|traceback|warning|exit code [1-9])", re.I)
_SENTENCE_RE = re.compile(r"(?<=[.!?])\s+")


def extract_lines(text: str, max_tokens: int, pattern: re.Pattern[str] = SIGNAL_RE, context: int = 1,
                  counter: Callable[[str], int] = count_tokens) -> str:
    """Keep matching lines plus `context` lines around each; mark the gaps.

    For a 2,000-line test log the failure is a dozen lines. Head-and-tail truncation
    keeps the first and last lines and may cut exactly the dozen that matter.
    """
    lines = text.splitlines()
    keep = set()
    for i, line in enumerate(lines):
        if pattern.search(line):
            keep.update(range(max(0, i - context), min(len(lines), i + context + 1)))
    if not keep:
        return truncate_to_tokens(text, max_tokens, counter, keep="both")
    out, prev = [], -1
    for i in sorted(keep):
        if i != prev + 1:
            out.append(f"[... {i - prev - 1} lines ...]")
        out.append(lines[i])
        prev = i
    if prev < len(lines) - 1:
        out.append(f"[... {len(lines) - 1 - prev} lines ...]")
    joined = "\n".join(out)
    if context > 0 and counter(joined) > max_tokens:
        return extract_lines(text, max_tokens, pattern, 0, counter)  # the signal outranks its context
    return truncate_to_tokens(joined, max_tokens, counter, keep="both")


def extractive_summary(turns: Sequence[str], max_tokens: int, counter: Callable[[str], int] = count_tokens) -> str:
    """Summarise old turns without a model: extracted facts first, then first sentences.

    Facts are the part of a conversation most likely to be needed later, so they are
    kept verbatim; everything else is cut to its first sentence.
    """
    extract = RuleFactExtractor()
    facts: dict[tuple[str, str], str] = {}
    other: list[str] = []
    for turn in turns:
        claims = extract(turn, t=0.0)
        for c in claims:
            if c.kind == "delete":
                facts.pop((c.subject, c.attribute), None)
            elif c.scope != "session" and c.confidence >= 0.5:
                facts[(c.subject, c.attribute)] = f"{c.subject} {c.attribute}: {c.value}"  # later wins
        if not claims and turn.strip():  # a turn with a claim must not bring its stale wording back
            other.append(_SENTENCE_RE.split(turn.strip())[0])
    lines = [f"- {f}" for f in facts.values()] + [f"- {o}" for o in other]
    out, used = [], 0
    for line in lines:
        cost = counter(line) + 1
        if used + cost > max_tokens:
            break
        out.append(line)
        used += cost
    return "\n".join(out)


SUMMARY_PROMPT = """Summarise the conversation below for an assistant that will continue it.
Keep every fact a later task could need (names, values, commands, decisions). Drop chit-chat.
At most {max_words} words.

{text}

Summary:"""


def model_summary(turns: Sequence[str], max_tokens: int, complete: Callable[[str], str],
                  counter: Callable[[str], int] = count_tokens) -> str:
    """Abstractive summary by any text-completion callable, hard-capped at max_tokens.

    The cap is enforced after the call because models do not reliably obey length
    instructions.
    """
    raw = complete(SUMMARY_PROMPT.format(max_words=max(10, int(max_tokens * 0.7)), text="\n".join(turns)))
    return truncate_to_tokens(raw.strip(), max_tokens, counter)


def compact_history(events: list[Block], keep_recent: int, max_summary_tokens: int,
                    summarize: Callable[[Sequence[str], int], str] = extractive_summary) -> list[Block]:
    """Replace all but the newest `keep_recent` events with one summary block."""
    events = sorted(events, key=lambda b: b.order)
    split = max(0, len(events) - keep_recent)
    old, recent = events[:split], events[split:]
    if not old:
        return recent
    summary = summarize([b.text for b in old], max_summary_tokens)
    head = Block("events", f"(summary of {len(old)} earlier events)\n{summary}",
                 value=max(b.value for b in old), order=old[0].order, id="summary")
    return [head] + recent


def edge_order(items: Sequence[T], key: Callable[[T], float]) -> list[T]:
    """Place the best item first, the second best last, the third second, and so on.

    Long-context models use the start and the end of a prompt more reliably than the
    middle (Liu et al., 2023, "Lost in the Middle"). This puts the weakest items there.
    """
    ranked = sorted(items, key=key, reverse=True)
    front, back = ranked[0::2], ranked[1::2]
    return front + back[::-1]"""Consolidation: turn many episodes into one reusable rule.

The pattern we look for inside each trajectory is a recovery:

    step i:   action A on entity X fails with error E
    steps ..: the agent runs some fix actions F1..Fk
    step j:   action A on X is retried and succeeds

Abstracting X away gives (A, E, F) templates. A template seen in enough episodes,
across enough different entities, becomes a `Procedure`. Requiring several entities
is what separates a general rule from a quirk of one project.
"""

from __future__ import annotations

import re
from collections import defaultdict
from dataclasses import dataclass

from .episodic import EpisodicStore
from .procedural import Procedure
from .records import Episode

_ERROR_RE = re.compile(r"\b([A-Z][A-Za-z]*(?:Error|Exception))\b")


def error_signature(observation: str) -> str | None:
    """The exception class name, the part of an error that repeats across runs."""
    m = _ERROR_RE.search(observation)
    return m.group(1) if m else None


def templatize(action: str, entity: str) -> str:
    return re.sub(rf"\b{re.escape(entity)}\b", "{entity}", action) if entity else action


@dataclass(frozen=True)
class Recovery:
    trigger: str
    error: str
    fix: tuple[str, ...]
    entity: str
    episode_ids: tuple[str, ...]


def find_recoveries(trajectory: list[Episode]) -> list[Recovery]:
    """Every fail -> fix -> retry-succeeds span in one time-ordered trajectory."""
    found = []
    for i, ep in enumerate(trajectory):
        err = error_signature(ep.observation)
        if ep.reward >= 0 or err is None:
            continue
        for j in range(i + 1, len(trajectory)):
            later = trajectory[j]
            if later.action == ep.action and later.reward > 0:
                # Keep only the fix steps that worked; failed guesses in between are noise.
                fix = tuple(templatize(e.action, ep.entity) for e in trajectory[i + 1:j] if e.reward >= 0)
                if fix:
                    found.append(Recovery(templatize(ep.action, ep.entity), err, fix, ep.entity,
                                          tuple(e.id for e in trajectory[i:j + 1])))
                break
            if later.action == ep.action:
                break  # retried and failed again: this span did not recover
    return found


def consolidate(store: EpisodicStore, min_support: int = 2, min_entities: int = 2) -> list[Procedure]:
    """Group recoveries across all trajectories and promote the recurring ones."""
    groups: dict[tuple[str, str, tuple[str, ...]], list[Recovery]] = defaultdict(list)
    for task in store.tasks():
        for rec in find_recoveries(store.trajectory(task)):
            groups[(rec.trigger, rec.error, rec.fix)].append(rec)
    procs = []
    for (trigger, error, fix), recs in sorted(groups.items()):
        entities = sorted({r.entity for r in recs})
        if len(recs) >= min_support and len(entities) >= min_entities:
            procs.append(Procedure(trigger, error, list(fix), support=len(recs), entities=entities))
    return procs"""Text embeddings: text -> unit vector, so that cosine similarity is a dot product.

Two embedders share one interface:

- `HashingEmbedder`: signed feature hashing of words and word pairs. No model, no
  download, bit-for-bit deterministic. It matches on shared words, not meaning.
- `TransformerEmbedder`: a small sentence encoder (all-MiniLM-L6-v2 by default) run
  through plain `transformers` with mean pooling. It matches paraphrases.

Shapes: `encode(list of N strings) -> [N, D]` float32, every row L2-normalised.
"""

from __future__ import annotations

import hashlib
import math
import re
from collections import Counter
from typing import Protocol

import torch

_WORD_RE = re.compile(r"[a-z0-9]+")
_STOP = frozenset(
    "a an the is are was were be been of for to in on at by with and or it this that what which "
    "do does did we you i our my me us please can could should would will".split()
)


class Embedder(Protocol):
    dim: int

    def encode(self, texts: list[str]) -> torch.Tensor: ...


def _stem(word: str) -> str:
    """Crude suffix stripping so 'deploys', 'deployed' and 'deploy' share a feature."""
    for suffix in ("ing", "ed", "es", "s"):
        if len(word) > len(suffix) + 2 and word.endswith(suffix):
            return word[: -len(suffix)]
    return word


def _features(text: str) -> Counter[str]:
    words = [_stem(w) for w in _WORD_RE.findall(text.lower()) if w not in _STOP]
    feats: Counter[str] = Counter(words)
    feats.update(f"{a}_{b}" for a, b in zip(words, words[1:]))
    return feats


def _bucket(feature: str, dim: int) -> tuple[int, float]:
    # Python's hash() is salted per process; blake2b gives the same bucket on every run.
    h = int.from_bytes(hashlib.blake2b(feature.encode(), digest_size=8).digest(), "little")
    return h % dim, (1.0 if (h >> 63) & 1 else -1.0)


class HashingEmbedder:
    """Signed feature hashing (Weinberger et al., 2009) with sublinear term frequency.

    The random sign makes collisions cancel in expectation instead of always adding,
    so the dot product stays an unbiased estimate of the shared-feature count.
    """

    def __init__(self, dim: int = 512) -> None:
        self.dim = dim

    def encode(self, texts: list[str]) -> torch.Tensor:
        out = torch.zeros(len(texts), self.dim)
        for i, text in enumerate(texts):
            for feat, tf in _features(text).items():
                j, sign = _bucket(feat, self.dim)
                out[i, j] += sign * (1.0 + math.log(tf))
        return torch.nn.functional.normalize(out, dim=-1)  # zero rows stay zero


class TransformerEmbedder:
    """Mean-pooled sentence embeddings from a Hugging Face encoder.

    all-MiniLM-L6-v2 is 6 layers, hidden size 384, about 22.7M parameters, trained
    contrastively on sentence pairs; mean pooling is the pooling it was trained with.
    """

    def __init__(self, name: str = "sentence-transformers/all-MiniLM-L6-v2", device: str = "cpu",
                 batch_size: int = 64) -> None:
        from transformers import AutoModel, AutoTokenizer

        self.tokenizer = AutoTokenizer.from_pretrained(name)
        self.model = AutoModel.from_pretrained(name).to(device).eval()
        self.device = device
        self.batch_size = batch_size
        self.dim = self.model.config.hidden_size

    @torch.no_grad()
    def encode(self, texts: list[str]) -> torch.Tensor:
        chunks = []
        for start in range(0, len(texts), self.batch_size):
            batch = self.tokenizer(texts[start:start + self.batch_size], padding=True, truncation=True,
                                   max_length=256, return_tensors="pt").to(self.device)
            hidden = self.model(**batch).last_hidden_state            # [B, L, D]
            mask = batch["attention_mask"].unsqueeze(-1).float()       # [B, L, 1]
            pooled = (hidden * mask).sum(1) / mask.sum(1).clamp(min=1)  # [B, D]: padding excluded
            chunks.append(torch.nn.functional.normalize(pooled, dim=-1).float().cpu())
        return torch.cat(chunks) if chunks else torch.zeros(0, self.dim)"""Episodic memory: an append-only log of (s, a, o, r, t) transitions.

Episodes are the raw material. They are cheap to write (no judgement needed) and too
verbose to put in context directly, so the rest of the package reads from them:
retrieval returns a few, consolidation turns many into one rule.
"""

from __future__ import annotations

import json
from dataclasses import asdict
from pathlib import Path
from typing import Iterator

from .records import Episode


class EpisodicStore:
    def __init__(self) -> None:
        self.episodes: list[Episode] = []

    def add(self, episode: Episode) -> Episode:
        self.episodes.append(episode)
        return episode

    def __len__(self) -> int:
        return len(self.episodes)

    def __iter__(self) -> Iterator[Episode]:
        return iter(self.episodes)

    def trajectory(self, task: str, session: int | None = None) -> list[Episode]:
        """All steps of one task in time order: the unit consolidation works on."""
        steps = [e for e in self.episodes if e.task == task and (session is None or e.session == session)]
        return sorted(steps, key=lambda e: e.t)

    def tasks(self) -> list[str]:
        return sorted({e.task for e in self.episodes})

    def recent(self, n: int) -> list[Episode]:
        return sorted(self.episodes, key=lambda e: e.t)[-n:]

    def save(self, path: str | Path) -> None:
        with open(path, "w") as f:
            for e in self.episodes:
                f.write(json.dumps(asdict(e), sort_keys=True) + "\n")

    @classmethod
    def load(cls, path: str | Path) -> "EpisodicStore":
        store = cls()
        with open(path) as f:
            for line in f:
                if line.strip():
                    store.add(Episode(**json.loads(line)))
        return store"""Exact vector index as one matrix: search is a matmul plus top-k.

Rows live in a preallocated [capacity, D] tensor that doubles when full, so adding
one memory is amortised O(D) instead of a full copy. Removal flips a mask bit;
removed rows score -inf and the slot is reused by the next add.

This is still exact (brute-force) search. At a few hundred thousand memories a
graph index such as HNSW starts to pay for itself; below that, one matmul wins.
"""

from __future__ import annotations

import torch


class TensorIndex:
    def __init__(self, dim: int, capacity: int = 1024, device: str = "cpu") -> None:
        self.dim = dim
        self.device = device
        self.matrix = torch.zeros(capacity, dim, device=device)   # [C, D]
        self.alive = torch.zeros(capacity, dtype=torch.bool, device=device)  # [C]
        self.slot_of: dict[str, int] = {}
        self.id_of: list[str | None] = [None] * capacity
        self.free: list[int] = []
        self.size = 0  # high-water mark of used slots

    def _grow(self, need: int) -> None:
        cap = self.matrix.shape[0]
        if need <= cap:
            return
        new_cap = max(need, 2 * cap)
        self.matrix = torch.cat([self.matrix, torch.zeros(new_cap - cap, self.dim, device=self.device)])
        self.alive = torch.cat([self.alive, torch.zeros(new_cap - cap, dtype=torch.bool, device=self.device)])
        self.id_of += [None] * (new_cap - cap)

    def add(self, ids: list[str], vectors: torch.Tensor) -> None:
        """vectors: [N, D], already L2-normalised. Re-adding an id overwrites it."""
        for id_, v in zip(ids, vectors.to(self.device)):
            if id_ in self.slot_of:
                slot = self.slot_of[id_]
            elif self.free:
                slot = self.free.pop()
            else:
                self._grow(self.size + 1)
                slot = self.size
                self.size += 1
            self.matrix[slot] = v
            self.alive[slot] = True
            self.slot_of[id_] = slot
            self.id_of[slot] = id_

    def remove(self, id_: str) -> None:
        slot = self.slot_of.pop(id_)
        self.alive[slot] = False
        self.id_of[slot] = None
        self.free.append(slot)

    def scores(self, queries: torch.Tensor) -> torch.Tensor:
        """queries: [Q, D] -> cosine for every slot, [Q, size]; dead slots are -inf."""
        sims = queries.to(self.device) @ self.matrix[: self.size].T          # [Q, size]
        return sims.masked_fill(~self.alive[: self.size], float("-inf"))

    def search(self, query: torch.Tensor, k: int) -> list[tuple[str, float]]:
        """query: [D]. Same contract as NaiveIndex.search."""
        return self.search_batch(query.unsqueeze(0), k)[0]

    def search_batch(self, queries: torch.Tensor, k: int) -> list[list[tuple[str, float]]]:
        """queries: [Q, D] -> Q lists of (id, cosine), best first."""
        k = min(k, len(self))
        if k == 0:
            return [[] for _ in range(queries.shape[0])]
        top = torch.topk(self.scores(queries), k, dim=-1)                       # values, indices: [Q, k]
        return [[(self.id_of[j], s) for s, j in zip(vals.tolist(), idx.tolist())]
                for vals, idx in zip(top.values, top.indices)]

    def __len__(self) -> int:
        return len(self.slot_of)"""Reference vector index: a Python list and a loop.

It is O(N * D) Python operations per query and exists to be obviously correct.
`index_fast.TensorIndex` must return the same ids and scores (tests check this).
"""

from __future__ import annotations

import torch


class NaiveIndex:
    def __init__(self, dim: int) -> None:
        self.dim = dim
        self.ids: list[str] = []
        self.vectors: list[list[float]] = []

    def add(self, ids: list[str], vectors: torch.Tensor) -> None:
        """vectors: [N, D], already L2-normalised."""
        for i, v in zip(ids, vectors.tolist()):
            self.ids.append(i)
            self.vectors.append(v)

    def remove(self, id_: str) -> None:
        j = self.ids.index(id_)
        del self.ids[j], self.vectors[j]

    def search(self, query: torch.Tensor, k: int) -> list[tuple[str, float]]:
        """query: [D]. Returns the k (id, cosine) pairs with the highest cosine."""
        q = query.tolist()
        scored = []
        for id_, v in zip(self.ids, self.vectors):
            dot = 0.0
            for a, b in zip(q, v):
                dot += a * b
            scored.append((id_, dot))
        scored.sort(key=lambda p: -p[1])
        return scored[:k]

    def __len__(self) -> int:
        return len(self.ids)"""Plug AgentMemory into the C10 harness without editing its loop.

The harness has two extension points, and we use exactly those:

    EventLog.subscribe(fn)      every event reaches the memory hook -> WRITE
    Agent(context=builder)      every model call is built by our builder -> READ

`attach_memory` wires them up. The agent loop itself does not change, which is the
test of whether the harness was designed well.

Every `harness` import below is a top-level name, and C10's own files are never edited.
tests/test_integration.py pins the names and attributes this module relies on, so a
change on the C10 side fails there with a clear message.
"""

from __future__ import annotations

import json
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Callable

_C10 = Path(__file__).resolve().parents[2] / "c10-agent-harness"
if _C10.exists() and str(_C10) not in sys.path:
    sys.path.insert(0, str(_C10))

from harness import Agent, AgentState, ContextBuilder, Event, Message, ModelResponse  # noqa: E402

from .budget import Block, BudgetError, ContextBudgeter, Section  # noqa: E402
from .consolidate import error_signature  # noqa: E402
from .memory import AgentMemory  # noqa: E402
from .records import Episode  # noqa: E402
from .tokens import count_tokens, truncate_to_tokens  # noqa: E402
from .writer import MemoryEvent  # noqa: E402

SECTIONS = [
    Section("instructions", "instructions"),
    Section("extras", "extras"),                  # the harness sections, such as the repo map
    Section("memory", "memory", max_tokens=400),
    Section("task", "task"),
    Section("events", "events", min_tokens=60),
]
_FRAME = 4  # chat framing tokens per message, the estimate the harness budgets with


def _dumps(obj: Any) -> str:
    return json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(",", ":"))


def count_message_tokens(messages: list[dict]) -> int:
    """Estimated tokens for a chat: content, tool-call arguments and framing per message."""
    total = 0
    for m in messages:
        total += _FRAME + count_tokens(m.get("content") or "")
        for c in m.get("tool_calls", []):
            total += count_tokens(c["function"]["name"]) + count_tokens(str(c["function"]["arguments"]))
    return total


def task_section(state: AgentState) -> str:
    return f"## Task\n{state.task}\n\n## Plan\n{state.plan.render()}\n\n## Step\n{state.step}"


@dataclass
class PackedContext:
    """What the Agent reads from a builder's result."""

    messages: list[dict]
    tools: list[dict]
    breakdown: dict[str, int]       # section name -> estimated tokens

    @property
    def tokens(self) -> int:
        return sum(self.breakdown.values())


def group_turns(history: list[Message]) -> list[list[Message]]:
    """Group messages so a tool result never loses the assistant call it answers."""
    turns: list[list[Message]] = []
    for m in history:
        if m.role == "tool" and turns:
            turns[-1].append(m)
        else:
            turns.append([m])
    return turns


def _render_turn(turn: list[Message]) -> str:
    parts = []
    for m in turn:
        parts.append(m.content or "")
        parts += [f"{c.name} {_dumps(c.arguments)}" for c in m.tool_calls]
    return "\n".join(p for p in parts if p)


class BudgetedContextBuilder(ContextBuilder):
    """A ContextBuilder that packs instructions, memories, task state and turns under B.

    The system message holds the stable text. Older turns are dropped or compressed by
    value density. The first user message and the newest turn are always kept: without
    them the model does not know what it was asked or what just happened.
    """

    def __init__(self, budget: int, memory: AgentMemory | None = None, instructions: str | None = None,
                 clock: Callable[[], float] = lambda: 0.0, k: int = 6,
                 query_fn: Callable[[AgentState], str] | None = None, sections: dict | None = None) -> None:
        super().__init__(instructions=instructions) if instructions else super().__init__()
        self.sections = dict(sections or {})
        self.budget = budget
        self.memory = memory
        self.clock = clock
        self.k = k
        self.query_fn = query_fn or (lambda s: f"{s.task} {s.notes.get('last_error', '')}")
        self.budgeter = ContextBudgeter(SECTIONS)

    def build(self, state: AgentState, history: list[Message], tools: list[dict]) -> PackedContext:
        tools_cost = check_tools_fit(tools, self.budget)
        room = self.budget - tools_cost
        blocks = [Block("instructions", self.instructions, required=True, compressible=False, id="instructions"),
                  Block("task", task_section(state), required=True, id="task")]
        names = []
        for name, fn in self.sections.items():
            if text := fn(state):
                names.append(name)
                blocks.append(Block("extras", text, value=0.6, order=len(names), id=f"extra:{name}"))
        if self.memory is not None:
            if self.memory.working is not None:
                blocks.append(Block("task", self.memory.working.render(), required=True, order=1, id="working"))
            for i, note in enumerate(self.memory.session_notes):
                blocks.append(Block("task", f"today only: {note}", value=1.0, order=2 + i, id=f"note{i}"))
            blocks += self.memory.memory_blocks(self.query_fn(state), self.clock(), self.k)
        turns = group_turns(history)
        share = (room - sum(self.budgeter.cost(b) for b in blocks if b.required)) // 2
        for i, turn in enumerate(turns):
            newest, first = i == len(turns) - 1, i == 0
            text = _render_turn(turn)
            if first and not newest:
                # The two required turns share what is left, or a long opening request
                # would take all of it and leave no room for what just happened.
                text = truncate_to_tokens(text, max(self.budgeter.min_compressed, share))
            blocks.append(Block("events", text, value=0.3 + 0.7 * (i + 1) / len(turns), order=i,
                                required=newest or first, id=f"turn{i}", overhead=_FRAME * len(turn) + 4))
        packed = self.budgeter.pack(blocks, room)
        by_id = {b.id: b for b in packed.blocks}

        def section_text(section: str) -> str:
            return "\n".join(b.text for b in sorted((b for b in packed.blocks if b.section == section),
                                                     key=lambda b: b.order))

        parts = {"instructions": self.instructions}
        parts |= {name: by_id[f"extra:{name}"].text for name in names if f"extra:{name}" in by_id}
        if memory_text := section_text("memory"):
            parts["memory"] = f"## Relevant memory\n{memory_text}"
        parts["task"] = section_text("task")  # last in the system message: closest to the history
        system = "\n\n".join(parts.values())
        kept: list[dict] = []
        for i, turn in enumerate(turns):
            b = by_id.get(f"turn{i}")
            if b is not None:
                kept += _turn_messages(turn, b, self.budgeter)
        breakdown = {name: count_tokens(text) for name, text in parts.items()}
        breakdown["tools"] = tools_cost
        breakdown["history"] = count_message_tokens(kept)
        return PackedContext([{"role": "system", "content": system}] + kept, tools, breakdown)


def check_tools_fit(tools: list[dict], budget: int) -> int:
    """The token cost of the tool schemas, which are not negotiable. Too big is a setup error."""
    cost = count_tokens(_dumps(tools))
    if cost >= budget:
        raise BudgetError(f"the tool schemas alone cost ~{cost} tokens, budget is {budget}: "
                          "raise the budget or register fewer tools")
    return cost


def _turn_messages(turn: list[Message], block: Block, budgeter: ContextBudgeter) -> list[dict]:
    """Messages for one kept turn. A compressed turn shortens every text in proportion.

    Tool arguments shrink value by value, so a kept call is still a well-formed call.
    """
    dicts = [m.to_dict() for m in turn]
    room = budgeter.counter(block.text)
    total = count_tokens(_render_turn(turn))
    if room >= total:
        return dicts

    def shrink(text: str, keep: str = "head") -> str:
        return truncate_to_tokens(text, max(8, room * count_tokens(text) // total), keep=keep)

    for d in dicts:
        if d["content"]:
            d["content"] = shrink(d["content"], "both" if d["role"] == "tool" else "head")
        for c in d.get("tool_calls", []):
            c["function"]["arguments"] = {k: shrink(v) if isinstance(v, str) else v
                                          for k, v in c["function"]["arguments"].items()}
    return dicts


class MemoryHook:
    """EventLog subscriber: turns harness events into memory writes.

    UserMessage -> memory.observe (the writer decides what is kept)
    ToolResult  -> memory.record_step, one (s, a, o, r, t) per call
    Final       -> memory.end_task, one retrievable episode per finished task
    """

    def __init__(self, memory: AgentMemory, state: AgentState, task_id: Callable[[], str] | None = None,
                 session: Callable[[], int] = lambda: 1, clock: Callable[[], float] = lambda: 1.0,
                 entity_of: Callable[[str, dict], str] = lambda name, args: str(next(iter(args.values()), "")),
                 reward_of: Callable[[str, dict, str, bool], float] | None = None) -> None:
        self.memory, self.state = memory, state
        # One id per run. Counting stored tasks keeps ids unique across runs and restarts,
        # and consolidation relies on that: it reads one trajectory per id.
        self.task_id = task_id or (lambda: f"task{len(memory.episodes.tasks()) + 1}")
        self.session, self.clock = session, clock
        self.entity_of = entity_of
        # A retry that worked must score above zero, or consolidation never sees a recovery.
        self.reward_of = reward_of or (lambda name, args, content, is_error: -1.0 if is_error else 1.0)
        self.pending: dict[str, tuple[str, dict]] = {}
        self.current: str | None = None  # the open task, None between runs

    def __call__(self, ev: Event) -> None:
        d: dict[str, Any] = ev.data
        if ev.type == "UserMessage" and d.get("kind") != "feedback":
            if ev.step == 0:
                self.current = self.task_id()
            # The opening message is a request, not knowledge, unless it states a fact.
            if ev.step > 0 or self.memory.extract(d["content"], self.clock()):
                self.memory.observe(MemoryEvent(d["content"], "user", self.clock()))
        elif ev.type == "ToolCall":
            self.pending[d["id"]] = (d["name"], d["arguments"])
        elif ev.type == "ToolResult":
            name, args = self.pending.pop(d["id"], (d["name"], {}))
            entity = self.entity_of(name, args)
            action = f"{name} {' '.join(str(v) for v in args.values())}".strip()
            reward = self.reward_of(name, args, d["content"], d["is_error"])
            self.memory.record_step(Episode(self.state.task, action, d["content"], reward, self.clock(),
                                            self.current or self.task_id(), self.session(), entity))
            self.state.notes["last_error"] = error_signature(d["content"]) or ""
        elif ev.type == "Final":
            self.close_task()

    def close_task(self) -> None:
        """Summarise the open task once. Safe to call again."""
        if self.current is not None:
            self.memory.end_task(self.current)
            self.current = None
        self.state.notes.pop("last_error", None)


def attach_memory(agent: Agent, memory: AgentMemory, budget: int, task_id: Callable[[], str] | None = None,
                  session: Callable[[], int] = lambda: 1, clock: Callable[[], float] = lambda: 1.0,
                  **hook_kwargs: Any) -> MemoryHook:
    """Give an existing Agent long-term memory and a budgeted context. Returns the hook.

    The sections of the agent's current builder, such as the repo map, stay in the
    prompt. Calling `memory.end_session()` between sessions is the caller's job.
    """
    check_tools_fit(agent.tools.schemas(), budget)  # fail here, not on the first model call
    agent.builder = BudgetedContextBuilder(budget, memory, agent.builder.instructions, clock,
                                           sections=agent.builder.sections)
    hook = MemoryHook(memory, agent.state, task_id, session, clock, **hook_kwargs)
    agent.log.subscribe(hook)
    run = agent.run

    def run_then_close(task: str):
        # A run that stops at max_steps or on a model error logs no Final event. Those
        # failures are worth remembering too, and only the return from `run` marks them.
        try:
            return run(task)
        finally:
            hook.close_task()

    agent.run = run_then_close
    return hook


class ReaderModel:
    """A harness ModelClient around any `(messages, tools) -> ModelResponse` function.

    It lets a rule policy drive the real loop: same tools, permissions and event log,
    only the thing producing the text is deterministic.
    """

    name = "rule-policy"

    def __init__(self, fn: Callable[[list[dict], list[dict]], ModelResponse]) -> None:
        self.fn = fn
        self.prompts: list[int] = []

    def complete(self, messages: list[dict], tools: list[dict]) -> ModelResponse:
        self.prompts.append(count_message_tokens(messages) + count_tokens(_dumps(tools)))
        return self.fn(messages, tools)"""AgentMemory: the write -> manage -> read loop in one object.

    observe(event)        WRITE   writer gate -> fact extraction -> ADD/UPDATE/SUPERSEDE/DELETE
    record_step(episode)  WRITE   raw (s, a, o, r, t) into the episodic log
    end_task(task)        MANAGE  summarise the trajectory into one retrievable episode
    end_session()         MANAGE  consolidate episodes into procedures, drop session notes
    retrieve(query)       READ    hybrid search over facts, episodes and procedures
    build_context(...)    READ    pack instructions, task state, memories, events and
                                  the latest observation under a token budget
"""

from __future__ import annotations

import json
from dataclasses import asdict
from pathlib import Path

from .budget import Block, ContextBudgeter, Packed
from .consolidate import consolidate, error_signature, find_recoveries
from .embed import Embedder, HashingEmbedder
from .episodic import EpisodicStore
from .procedural import Procedure, ProcedureStore
from .records import Episode, MemoryItem, skip_ids_in
from .retrieval import HybridRetriever, HybridWeights, Scored
from .semantic import Fact, FactStore, Op, RuleFactExtractor
from .working import TaskState
from .writer import MemoryEvent, MemoryWriter, WriteDecision


class AgentMemory:
    def __init__(self, embedder: Embedder | None = None, weights: HybridWeights | None = None,
                 use_writer: bool = True, supersede: bool = True, consolidate_min_support: int = 2,
                 scope_gate: bool = True) -> None:
        self.embedder = embedder or HashingEmbedder()
        self.writer = MemoryWriter(self.embedder)
        self.extract = RuleFactExtractor()
        self.facts = FactStore()
        self.episodes = EpisodicStore()
        self.procedures = ProcedureStore()
        self.retriever = HybridRetriever(self.embedder, weights)
        self.budgeter = ContextBudgeter()
        self.working: TaskState | None = None
        self.session_notes: list[str] = []      # session-scoped statements: in context today, gone tomorrow
        self.use_writer = use_writer            # False: store everything (ablation)
        self.supersede = supersede              # False: append-only facts (ablation)
        self.consolidate_min_support = consolidate_min_support
        self.scope_gate = scope_gate            # False: "just for today" persists (ablation)
        self._item_of_fact: dict[str, str] = {}
        self._written: list[str] = []           # event texts the writer has accepted (novelty reference)

    # ----------------------------------------------------------------- write

    def observe(self, event: MemoryEvent) -> tuple[WriteDecision, list[tuple[Op | str, str]]]:
        """Run one event through the writer and, if it passes, into the stores."""
        claims = self.extract(event.text, event.t, event.source)
        edits = any(self.facts.decide(c) in (Op.SUPERSEDE, Op.DELETE) for c in claims)
        decision = self.writer.should_store(event, edits_memory=edits)
        if self.scope_gate and decision.scores.scope == "session":
            self.session_notes.append(event.text)
            return decision, []
        if self.use_writer and not decision.store:
            return decision, []
        ops: list[tuple[Op | str, str]] = []
        for claim in claims:
            if not self.supersede and claim.kind == "assert":
                fact = Fact(claim.subject, claim.attribute, claim.value or "", claim.t, claim.confidence,
                            valid_from=claim.t)
                self.facts.facts.append(fact)          # append-only: every version stays active
                ops.append((Op.ADD, self._index_fact(fact, decision.scores.importance)))
                continue
            op, fact = self.facts.apply(claim)
            ops.append((op, self._sync(op, fact, decision.scores.importance)))
        if not claims:  # no structured fact: keep the text itself as an episodic note
            item = MemoryItem("episodic", event.text, event.t, decision.scores.importance,
                              decision.scores.confidence, decision.scores.scope, event.source)
            self.retriever.add(item)
            ops.append(("NOTE", item.id))
        self.writer.remember(event.text)
        self._written.append(event.text)
        return decision, ops

    def _index_fact(self, fact: Fact, importance: float) -> str:
        item = MemoryItem("semantic", fact.text(), fact.t, importance, fact.confidence, "project",
                          fact.source, meta={"fact_id": fact.id})
        self.retriever.add(item)
        self._item_of_fact[fact.id] = item.id
        return item.id

    def _sync(self, op: Op, fact: Fact | None, importance: float) -> str:
        """Mirror a FactStore operation into the retrieval index."""
        if fact is None:
            return ""
        if op is Op.ADD:
            return self._index_fact(fact, importance)
        if op is Op.SUPERSEDE:
            old = next(f for f in self.facts.facts if f.superseded_by == fact.id)
            self.retriever.remove(self._item_of_fact.pop(old.id, ""))
            return self._index_fact(fact, importance)
        if op is Op.DELETE:
            item_id = self._item_of_fact.pop(fact.id, "")
            self.retriever.remove(item_id)
            return item_id
        if op is Op.UPDATE:
            item = self.retriever.items[self._item_of_fact[fact.id]]
            item.t, item.confidence = fact.t, fact.confidence
            return item.id
        return ""  # NOOP

    def record_step(self, episode: Episode) -> None:
        self.episodes.add(episode)

    # ----------------------------------------------------------------- manage

    def end_task(self, task: str) -> MemoryItem | None:
        """Summarise one finished trajectory into a single episodic memory."""
        steps = self.episodes.trajectory(task)
        if not steps:
            return None
        trace = "; ".join(f"`{e.action}` -> {error_signature(e.observation) or 'ok'}" for e in steps)
        reward = steps[-1].reward
        fixed = bool(find_recoveries(steps))
        item = MemoryItem("episodic", f"episode {task} (session {steps[0].session}): {trace}", steps[-1].t,
                          importance=0.9 if fixed else 0.4, source="agent",
                          meta={"task": task, "entity": steps[0].entity, "reward": reward})
        self.retriever.add(item)
        return item

    def end_session(self) -> list[Procedure]:
        """Consolidate, then forget what was only true for this session."""
        self.session_notes.clear()
        new = []
        for proc in consolidate(self.episodes, min_support=self.consolidate_min_support):
            known = self.procedures.lookup(proc.trigger, proc.error)
            merged = self.procedures.add(proc)
            item_id = f"proc-{merged.id}"
            self.retriever.remove(item_id)  # re-index with the updated support count
            self.retriever.add(MemoryItem("procedural", merged.text(), max(e.t for e in self.episodes),
                                          importance=1.0, source="consolidation", id=item_id))
            if known is None:
                new.append(merged)
        return new

    # ----------------------------------------------------------------- read

    def retrieve(self, query: str, now: float, k: int = 5) -> list[Scored]:
        return self.retriever.search(query, now, k)

    def build_context(self, instructions: str, request: str, now: float, budget: int,
                      recent_events: list[str] = (), observation: str | None = None, k: int = 8,
                      query: str | None = None) -> Packed:
        """Pack one context. `query` defaults to the request; pass the latest error too
        when the next decision depends on it."""
        blocks = [Block("instructions", instructions, required=True, compressible=False, id="instructions")]
        if self.working is not None:
            blocks.append(Block("task", self.working.render(), required=True, id="task"))
        for i, note in enumerate(self.session_notes):
            blocks.append(Block("task", f"today only: {note}", value=1.0, order=1 + i, id=f"note{i}"))
        blocks += self.memory_blocks(query or request, now, k)
        n = len(recent_events)
        for i, ev in enumerate(recent_events):
            # Newer events are worth more; the newest is worth as much as a strong memory.
            blocks.append(Block("events", ev, value=0.3 + 0.7 * (i + 1) / n, order=i, id=f"ev{i}"))
        if observation:
            blocks.append(Block("observation", observation, value=0.9, id="obs"))
        blocks.append(Block("request", request, required=True, compressible=False, id="request"))
        return self.budgeter.pack(blocks, budget)

    def memory_blocks(self, query: str, now: float, k: int = 8) -> list[Block]:
        """The retrieved memories as candidate blocks; the caller packs them."""
        return [Block("memory", f"- {hit.item.text}", value=hit.score, order=rank, id=hit.item.id)
                for rank, hit in enumerate(self.retrieve(query, now, k))]

    # ----------------------------------------------------------------- persistence

    def save(self, path: str | Path) -> None:
        state = {
            "facts": json.loads(self.facts.to_json()),
            "episodes": [asdict(e) for e in self.episodes],
            "procedures": [asdict(p) for p in self.procedures.procedures],
            "items": [asdict(it) for it in self.retriever.items.values()],
            "item_of_fact": self._item_of_fact,
            "written": self._written,
        }
        Path(path).write_text(json.dumps(state, sort_keys=True))

    @classmethod
    def load(cls, path: str | Path, embedder: Embedder | None = None) -> "AgentMemory":
        state = json.loads(Path(path).read_text())
        mem = cls(embedder)
        skip_ids_in(x["id"] for key in ("episodes", "procedures", "items") for x in state[key])
        mem.facts = FactStore.from_json(json.dumps(state["facts"]))
        skip_ids_in(f.id for f in mem.facts.facts)
        for e in state["episodes"]:
            mem.episodes.add(Episode(**e))
        mem.procedures.procedures = [Procedure(**p) for p in state["procedures"]]
        for it in state["items"]:
            mem.retriever.add(MemoryItem(**it))
        for text in state["written"]:
            mem.writer.remember(text)
        mem._written = list(state["written"])
        mem._item_of_fact = state["item_of_fact"]
        return mem"""Procedural memory: reusable strategies, stored as templated steps with a track record.

A procedure says what to do, not what is true. It carries its own evidence (how many
episodes it came from, how often it worked since), so a strategy that stops working
loses rank instead of being followed forever.
"""

from __future__ import annotations

from dataclasses import dataclass, field

from .records import new_id


@dataclass
class Procedure:
    """"When `trigger` fails with `error`, run `steps`, then retry."

    Templates use `{entity}` for the object, so one procedure covers every project.
    """

    trigger: str              # e.g. "deploy {entity}"
    error: str                # e.g. "MigrationError"
    steps: list[str]          # e.g. ["migrate {entity}"]
    support: int = 1          # episodes it was consolidated from
    entities: list[str] = field(default_factory=list)
    successes: int = 0        # outcomes recorded after it was written
    failures: int = 0
    id: str = field(default_factory=lambda: new_id("p"))

    @property
    def success_rate(self) -> float:
        """Laplace-smoothed, so a brand-new procedure starts at 0.5, not at 0 or 1."""
        return (self.successes + 1) / (self.successes + self.failures + 2)

    def instantiate(self, entity: str) -> list[str]:
        return [s.format(entity=entity) for s in self.steps]

    def text(self) -> str:
        steps = ", then ".join(f"`{s}`" for s in self.steps)
        return (f"rule: when `{self.trigger}` fails with {self.error}, run {steps} and retry "
                f"(from {self.support} episodes over {len(self.entities)} projects)")


class ProcedureStore:
    def __init__(self) -> None:
        self.procedures: list[Procedure] = []

    def add(self, proc: Procedure) -> Procedure:
        """Merge with an existing procedure that has the same trigger, error and steps."""
        for p in self.procedures:
            if (p.trigger, p.error, p.steps) == (proc.trigger, proc.error, proc.steps):
                p.support = max(p.support, proc.support)
                p.entities = sorted(set(p.entities) | set(proc.entities))
                return p
        self.procedures.append(proc)
        return proc

    def lookup(self, trigger: str, error: str) -> Procedure | None:
        """The best procedure for this failure, ranked by its track record."""
        matches = [p for p in self.procedures if p.trigger == trigger and p.error == error]
        return max(matches, key=lambda p: (p.success_rate, p.support), default=None)

    def record_outcome(self, proc_id: str, success: bool) -> None:
        for p in self.procedures:
            if p.id == proc_id:
                if success:
                    p.successes += 1
                else:
                    p.failures += 1

    def __len__(self) -> int:
        return len(self.procedures)"""The records memory is made of.

`Episode` is one raw transition. `MemoryItem` is anything the retriever can return:
an episode summary, a semantic fact, or a procedure. Both are plain dataclasses so
the whole store serialises to JSON and diffs cleanly.
"""

from __future__ import annotations

import itertools
import re
from dataclasses import dataclass, field
from typing import Any, Iterable, Literal

Kind = Literal["episodic", "semantic", "procedural"]
Status = Literal["active", "superseded", "deleted"]
Scope = Literal["global", "project", "session"]

_ids = itertools.count(1)


def new_id(prefix: str) -> str:
    return f"{prefix}{next(_ids):05d}"


def reset_ids() -> None:
    """Restart id counters so runs and tests produce identical stores."""
    global _ids
    _ids = itertools.count(1)


def skip_ids_in(ids: Iterable[str]) -> None:
    """Move the counter past ids read from disk, so a new process cannot reuse one."""
    global _ids
    numbers = [int(m[0]) for i in ids if (m := re.search(r"\d+$", i))]
    start = next(_ids)
    _ids = itertools.count(max([start, *(n + 1 for n in numbers)]))


@dataclass
class Episode:
    """One transition (s, a, o, r, t).

    state:       what the agent was trying to do when it acted (the task state, rendered)
    action:      the tool call it made, as text
    observation: what came back
    reward:      +1 success, -1 failure, 0 neutral
    t:           logical time (session + step / 1000); recency is computed from it
    entity:      the object the action touched; consolidation abstracts over it
    """

    state: str
    action: str
    observation: str
    reward: float
    t: float
    task: str = ""
    session: int = 0
    entity: str = ""
    id: str = field(default_factory=lambda: new_id("ep"))

    def text(self) -> str:
        return f"{self.state} | action: {self.action} | result: {self.observation} | reward: {self.reward:+.0f}"


@dataclass
class MemoryItem:
    """A retrievable memory. `status` is how UPDATE/SUPERSEDE/DELETE are recorded:
    nothing is physically removed, so the history stays auditable."""

    kind: Kind
    text: str
    t: float
    importance: float = 0.5
    confidence: float = 1.0
    scope: Scope = "global"
    source: str = "user"
    status: Status = "active"
    meta: dict[str, Any] = field(default_factory=dict)
    id: str = field(default_factory=lambda: new_id("m"))"""Hybrid retrieval: rank memories by meaning, age and importance together.

    S = alpha * S_semantic + beta * S_recency + gamma * S_importance

    S_semantic   = max(0, cos(query, memory))            in [0, 1]
    S_recency    = 0.5 ** ((now - t_memory) / half_life)  in (0, 1]
    S_importance = importance written by the writer       in [0, 1]

This is the scoring rule of Generative Agents (Park et al., 2023). They min-max
normalise each term over the candidates; we keep fixed ranges instead, so a score
means the same thing from one query to the next and the weights stay interpretable.
"""

from __future__ import annotations

from dataclasses import dataclass

import torch

from .embed import Embedder
from .index_fast import TensorIndex
from .records import Kind, MemoryItem


@dataclass
class HybridWeights:
    alpha: float = 1.0      # semantic
    beta: float = 0.5       # recency
    gamma: float = 0.3      # importance
    half_life: float = 3.0  # in logical time units (sessions)


@dataclass
class Scored:
    item: MemoryItem
    score: float
    semantic: float
    recency: float
    importance: float


class HybridRetriever:
    def __init__(self, embedder: Embedder, weights: HybridWeights | None = None) -> None:
        self.embedder = embedder
        self.weights = weights or HybridWeights()
        self.index = TensorIndex(embedder.dim)
        self.items: dict[str, MemoryItem] = {}

    def add(self, item: MemoryItem) -> None:
        self.items[item.id] = item
        self.index.add([item.id], self.embedder.encode([item.text]))

    def remove(self, item_id: str) -> None:
        """Superseded and deleted memories leave the index; they stay in the store's history."""
        if item_id in self.items:
            del self.items[item_id]
            self.index.remove(item_id)

    def components(self, query: str, now: float) -> tuple[list[MemoryItem], torch.Tensor]:
        """Every live memory and its three score terms, [N, 3] = (semantic, recency, importance)."""
        q = self.embedder.encode([query])                                          # [1, D]
        sims = self.index.scores(q)[0]                                             # [size], dead = -inf
        slots = [self.index.slot_of[i] for i in self.items]
        items = list(self.items.values())
        semantic = sims[slots].clamp(min=0.0)                                      # [N]
        ages = torch.tensor([now - it.t for it in items], dtype=torch.float32)
        recency = 0.5 ** (ages.clamp(min=0) / self.weights.half_life)              # [N]
        importance = torch.tensor([it.importance for it in items], dtype=torch.float32)
        return items, torch.stack([semantic, recency, importance], dim=-1)

    def search(self, query: str, now: float, k: int = 5, kinds: set[Kind] | None = None,
               mmr_lambda: float | None = None) -> list[Scored]:
        if not self.items:
            return []
        items, comp = self.components(query, now)
        w = torch.tensor([self.weights.alpha, self.weights.beta, self.weights.gamma], dtype=torch.float32)
        total = comp @ w                                                            # [N]
        keep = [i for i, it in enumerate(items) if it.status == "active" and (kinds is None or it.kind in kinds)]
        order = sorted(keep, key=lambda i: -float(total[i]))
        if mmr_lambda is not None:
            order = self._mmr(items, order[: 4 * k], total, k, mmr_lambda)
        return [Scored(items[i], float(total[i]), *map(float, comp[i])) for i in order[:k]]

    def _mmr(self, items: list[MemoryItem], order: list[int], total: torch.Tensor, k: int,
             lam: float) -> list[int]:
        """Maximal marginal relevance: trade score against similarity to what is already picked."""
        vecs = self.embedder.encode([items[i].text for i in order])                 # [C, D]
        picked: list[int] = []
        while order and len(picked) < k:
            def mmr(pos: int) -> float:
                redundancy = max((float(vecs[pos] @ vecs[p]) for p in picked), default=0.0)
                return lam * float(total[order[pos]]) - (1 - lam) * redundancy
            best = max((p for p in range(len(order)) if p not in picked), key=mmr, default=None)
            if best is None:
                break
            picked.append(best)
        return [order[p] for p in picked]"""Semantic memory: stable facts, keyed by (subject, attribute), with an edit history.

Facts arrive as `Claim`s from an extractor. `FactStore.apply` turns each claim into
exactly one operation:

    ADD        no fact for this key yet
    UPDATE     same value again: refresh the time, raise confidence
    SUPERSEDE  a new value replaces the old one; the old one is closed, not erased
    DELETE     the user retracted the fact; a tombstone records when
    NOOP       a weak claim contradicts a strong fact; keep the fact, log the conflict

The point is the last four. An append-only store keeps both "port 8080" and
"port 9090" forever and leaves the model to guess which is current.
"""

from __future__ import annotations

import json
import re
from dataclasses import asdict, dataclass, field
from enum import Enum
from typing import Callable, Literal

from .records import new_id


class Op(str, Enum):
    ADD = "ADD"
    UPDATE = "UPDATE"
    SUPERSEDE = "SUPERSEDE"
    DELETE = "DELETE"
    NOOP = "NOOP"


@dataclass
class Claim:
    """One extracted statement, before the store has judged it."""

    subject: str
    attribute: str
    value: str | None              # None for a retraction
    t: float
    confidence: float = 0.9
    scope: str = "project"
    kind: Literal["assert", "delete"] = "assert"
    source: str = "user"
    evidence: str = ""


@dataclass
class Fact:
    subject: str
    attribute: str
    value: str
    t: float
    confidence: float = 0.9
    source: str = "user"
    status: Literal["active", "superseded", "deleted"] = "active"
    valid_to: float | None = None
    superseded_by: str | None = None
    support: int = 1
    valid_from: float | None = None   # when it became true; `t` is when it was last confirmed
    id: str = field(default_factory=lambda: new_id("f"))

    @property
    def key(self) -> tuple[str, str]:
        return (self.subject, self.attribute)

    def text(self) -> str:
        return f"{self.subject} {self.attribute}: {self.value}"


def _same(a: str, b: str) -> bool:
    return a.strip("` ").casefold() == b.strip("` ").casefold()


class FactStore:
    """Facts plus the log of every operation applied to them."""

    def __init__(self, override_margin: float = 0.3) -> None:
        # A contradicting claim must be at most this much less confident than the
        # current fact to replace it. 0.3 lets a confident user statement (0.9)
        # overwrite another (0.9) but stops a hedge (0.4) from overwriting either.
        self.override_margin = override_margin
        self.facts: list[Fact] = []
        self.log: list[tuple[Op, Claim, str | None]] = []   # (op, claim, id of the fact touched)

    def current(self, subject: str, attribute: str) -> Fact | None:
        for f in reversed(self.facts):
            if f.key == (subject, attribute) and f.status == "active":
                return f
        return None

    def active(self) -> list[Fact]:
        return [f for f in self.facts if f.status == "active"]

    def history(self, subject: str, attribute: str) -> list[Fact]:
        return sorted((f for f in self.facts if f.key == (subject, attribute)), key=lambda f: f.valid_from)

    def as_of(self, subject: str, attribute: str, t: float) -> Fact | None:
        """What we believed at time t: the fact whose validity interval contains t."""
        for f in self.history(subject, attribute):
            if f.valid_from <= t and (f.valid_to is None or t < f.valid_to):
                return f
        return None

    def decide(self, claim: Claim) -> Op:
        """Which operation `claim` would cause, without applying it."""
        cur = self.current(claim.subject, claim.attribute)
        if claim.kind == "delete":
            return Op.NOOP if cur is None else Op.DELETE
        if cur is None:
            return Op.ADD
        if _same(cur.value, claim.value or ""):
            return Op.UPDATE
        if claim.confidence + self.override_margin < cur.confidence:
            return Op.NOOP  # a weak contradiction: keep the fact, log the claim
        return Op.SUPERSEDE

    def apply(self, claim: Claim) -> tuple[Op, Fact | None]:
        op = self.decide(claim)
        cur = self.current(claim.subject, claim.attribute)
        if op is Op.ADD:
            return self._record(op, claim, self._insert(claim))
        if op is Op.UPDATE:
            cur.t = claim.t
            cur.confidence = 1 - (1 - cur.confidence) * (1 - claim.confidence)  # noisy-OR corroboration
            cur.support += 1
        elif op is Op.SUPERSEDE:
            new = self._insert(claim)
            cur.status, cur.valid_to, cur.superseded_by = "superseded", claim.t, new.id
            return self._record(op, claim, new)
        elif op is Op.DELETE:
            cur.status, cur.valid_to = "deleted", claim.t
        return self._record(op, claim, cur)

    def conflicts(self) -> list[Claim]:
        """Claims that contradicted a fact and lost. Worth surfacing to a human."""
        return [c for op, c, fid in self.log if op is Op.NOOP and fid is not None]

    def _insert(self, claim: Claim) -> Fact:
        fact = Fact(claim.subject, claim.attribute, claim.value or "", claim.t, claim.confidence, claim.source,
                    valid_from=claim.t)
        self.facts.append(fact)
        return fact

    def _record(self, op: Op, claim: Claim, fact: Fact | None) -> tuple[Op, Fact | None]:
        self.log.append((op, claim, fact.id if fact else None))
        return op, fact

    def to_json(self) -> str:
        return json.dumps([asdict(f) for f in self.facts], sort_keys=True)

    @classmethod
    def from_json(cls, s: str) -> "FactStore":
        store = cls()
        store.facts = [Fact(**d) for d in json.loads(s)]
        return store


# --- extraction --------------------------------------------------------------------

_VALUE = r"(?P<val>`[^`]+`|[\w./:@-]+)"
_ATTR = r"(?P<attr>[a-z][a-z ]*?)"
_SUBJ = r"(?P<subj>[a-z][\w-]*)"
_PATTERNS: list[tuple[re.Pattern[str], str]] = [
    (re.compile(rf"\bforget the {_ATTR} (?:for|of) {_SUBJ}\b", re.I), "delete"),
    (re.compile(rf"\b(?:moved|changed|switched) the {_ATTR} (?:for|of) {_SUBJ} to {_VALUE}", re.I), "assert"),
    (re.compile(rf"\bthe {_ATTR} (?:for|of) {_SUBJ} (?:is now|is|might be) {_VALUE}", re.I), "assert"),
    (re.compile(rf"\b{_SUBJ}'s {_ATTR} is {_VALUE}", re.I), "assert"),
]
HEDGE_RE = re.compile(r"\b(i think|maybe|might|probably|not sure|i guess)\b", re.I)
TRANSIENT_RE = re.compile(r"\b(just for today|for today|for now|this time|temporarily|right now)\b", re.I)


class RuleFactExtractor:
    """Regex extraction for the phrasings the benchmark world uses.

    Real systems ask an LLM to do this step (see `LLMFactExtractor`). Rules keep the
    benchmark exact: every extraction error is visible and reproducible.
    """

    def __call__(self, text: str, t: float, source: str = "user") -> list[Claim]:
        claims = []
        for sentence in re.split(r"(?<=[.!?])\s+", text):
            for pattern, kind in _PATTERNS:
                m = pattern.search(sentence)
                if not m:
                    continue
                hedged = bool(HEDGE_RE.search(sentence))
                claims.append(Claim(
                    subject=m["subj"].lower(), attribute=m["attr"].lower().strip(),
                    value=None if kind == "delete" else m["val"].rstrip(".,").strip("`"),
                    t=t, confidence=0.4 if hedged else 0.9,
                    scope="session" if TRANSIENT_RE.search(sentence) else "project",
                    kind=kind, source=source, evidence=sentence))
                break  # one claim per sentence; patterns are ordered most specific first
        return claims


EXTRACT_PROMPT = """Extract durable facts from the message as a JSON list.
Each item: {{"subject": str, "attribute": str, "value": str or null, "op": "assert" or "delete", "confidence": 0-1}}.
Use "delete" when the user retracts a fact. Lower confidence for hedged statements. Return [] if none.

Message: {text}
JSON:"""


class LLMFactExtractor:
    """Ask a model for claims as JSON, then validate every field before trusting it."""

    def __init__(self, complete: Callable[[str], str]) -> None:
        self.complete = complete

    def __call__(self, text: str, t: float, source: str = "user") -> list[Claim]:
        raw = self.complete(EXTRACT_PROMPT.format(text=text))
        raw = re.sub(r"^```(?:json)?|```$", "", raw.strip(), flags=re.M).strip()
        try:
            items = json.loads(raw)
        except json.JSONDecodeError:
            return []  # a malformed extraction must cost us a memory, never corrupt the store
        claims = []
        for it in items if isinstance(items, list) else []:
            if not isinstance(it, dict) or not isinstance(it.get("subject"), str) or not isinstance(it.get("attribute"), str):
                continue
            kind = "delete" if it.get("op") == "delete" else "assert"
            value = it.get("value")
            if kind == "assert" and not isinstance(value, str):
                continue
            conf = it.get("confidence", 0.7)
            conf = min(1.0, max(0.0, float(conf))) if isinstance(conf, (int, float)) else 0.7
            claims.append(Claim(it["subject"].lower(), it["attribute"].lower(), value if kind == "assert" else None,
                                t, conf, "project", kind, source, text))
        return claims"""Token counting and token-aware truncation.

Every decision in this package is priced in tokens, so the counter is the unit of
account. The default counter is a regex word-piece estimate: deterministic, fast and
dependency-free. `HFTokenCounter` gives the exact count for a real tokenizer.
"""

from __future__ import annotations

import re
from functools import lru_cache
from typing import Callable, Literal, Protocol

_TOKEN_RE = re.compile(r"\w+|[^\w\s]")


class TokenCounter(Protocol):
    def __call__(self, text: str) -> int: ...


@lru_cache(maxsize=65536)
def count_tokens(text: str) -> int:
    """Estimated token count: one per word or punctuation mark, more for long words.

    This is the same estimate the C10 harness budgets with, so a budget means the
    same thing in both packages. It lands near a BPE count on English and code (the
    README reports the measured ratio against the SmolLM2 tokenizer).
    """
    return sum(1 + len(p) // 8 for p in _TOKEN_RE.findall(text))


class HFTokenCounter:
    """Exact counts from a Hugging Face tokenizer, e.g. the model the agent runs."""

    def __init__(self, name: str = "HuggingFaceTB/SmolLM2-135M-Instruct") -> None:
        from transformers import AutoTokenizer

        self.tokenizer = AutoTokenizer.from_pretrained(name)

    def __call__(self, text: str) -> int:
        return len(self.tokenizer(text, add_special_tokens=False)["input_ids"])


def truncate_to_tokens(text: str, max_tokens: int, counter: Callable[[str], int] = count_tokens,
                       keep: Literal["head", "tail", "both"] = "head") -> str:
    """Cut `text` to at most `max_tokens`, cutting on line boundaries where possible.

    keep="both" keeps the head and the tail and marks the gap. That is the right
    default for tool output: the command echo is at the top, the error at the bottom.
    """
    if counter(text) <= max_tokens:
        return text
    if max_tokens <= 0:
        return ""
    lines = text.splitlines()
    if keep == "both":
        marker_budget = 12  # "[... N lines omitted ...]" costs 11 tokens
        half = max(1, (max_tokens - marker_budget) // 2)
        head = _take_lines(lines, half, counter)
        tail = _take_lines(lines[::-1], half, counter)[::-1]
        if not head and not tail:
            return _cut_words(text, max_tokens, counter, "head")
        omitted = len(lines) - len(head) - len(tail)
        return "\n".join(head + [f"[... {omitted} lines omitted ...]"] + tail)
    if keep == "tail":
        kept = _take_lines(lines[::-1], max_tokens, counter)[::-1]
    else:
        kept = _take_lines(lines, max_tokens, counter)
    if kept:
        return "\n".join(kept)
    return _cut_words(text, max_tokens, counter, keep)


def _cut_words(text: str, max_tokens: int, counter: Callable[[str], int], keep: str) -> str:
    """One line longer than the budget: cut on words, so the result still respects the count."""
    words = text.split()
    if keep == "tail":
        words = words[::-1]
    out: list[str] = []
    for word in words:
        if counter(" ".join(out + [word])) > max_tokens:
            break
        out.append(word)
    return " ".join(out[::-1] if keep == "tail" else out)


def _take_lines(lines: list[str], max_tokens: int, counter: Callable[[str], int]) -> list[str]:
    out: list[str] = []
    used = 0
    for line in lines:
        cost = counter(line) + 1  # +1 for the newline that joins it
        if used + cost > max_tokens:
            break
        out.append(line)
        used += cost
    return out"""Working memory: the explicit task state the agent carries from step to step.

Working memory is not retrieved. It is always in context, it is small, and the agent
rewrites it as the task moves. Keeping it as a structured object (instead of hoping the
model re-derives it from the transcript) is what lets compaction throw the transcript
away without losing the plot.
"""

from __future__ import annotations

import json
from dataclasses import asdict, dataclass, field
from typing import Any


@dataclass
class PlanStep:
    text: str
    done: bool = False


@dataclass
class TaskState:
    """The goal, where we are, and what is still unknown."""

    goal: str
    current_step: str = ""
    plan: list[PlanStep] = field(default_factory=list)
    open_questions: list[str] = field(default_factory=list)
    constraints: list[str] = field(default_factory=list)

    def apply(self, update: dict[str, Any]) -> None:
        """Merge an update the model emitted, e.g. {"done": ["inspect"], "current_step": "fix"}.

        Updates are small deltas, not full rewrites, so a malformed update can only
        damage the fields it names.
        """
        if "current_step" in update:
            self.current_step = str(update["current_step"])
        for text in update.get("add_steps", []):
            self.plan.append(PlanStep(str(text)))
        for text in update.get("done", []):
            for step in self.plan:
                if step.text == text:
                    step.done = True
        for q in update.get("ask", []):
            if q not in self.open_questions:
                self.open_questions.append(str(q))
        for q in update.get("answered", []):
            if q in self.open_questions:
                self.open_questions.remove(q)
        for c in update.get("constraints", []):
            if c not in self.constraints:
                self.constraints.append(str(c))

    def render(self) -> str:
        """The block that goes into context. Checkboxes read well to models and humans."""
        lines = [f"goal: {self.goal}"]
        if self.current_step:
            lines.append(f"current step: {self.current_step}")
        lines += [f"[{'x' if s.done else ' '}] {s.text}" for s in self.plan]
        lines += [f"open question: {q}" for q in self.open_questions]
        lines += [f"constraint: {c}" for c in self.constraints]
        return "\n".join(lines)

    def to_json(self) -> str:
        return json.dumps(asdict(self), sort_keys=True)

    @classmethod
    def from_json(cls, s: str) -> "TaskState":
        d = json.loads(s)
        d["plan"] = [PlanStep(**p) for p in d.get("plan", [])]
        return cls(**d)"""The memory writer: decide whether an event deserves to become a long-term memory.

`should_store(event)` scores five things and combines them:

    novelty     1 - max cosine to what is already stored      (do we know this?)
    stability   will it still be true next session?           (a port vs. a PID)
    importance  will getting it wrong cost something?         (explicit asks, errors, reward)
    confidence  how much do we trust the source?              (user > tool > model guess)
    scope       global / project / session                    (session facts never persist)

Scope, novelty and confidence are gates. Stability, importance and confidence then
form a weighted score against a threshold. The weights below are hand-set and
documented, not learned; the tests pin the decisions on a fixed set of events so a
change in weights is visible.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Callable, Literal

import torch

from .embed import Embedder
from .semantic import HEDGE_RE, TRANSIENT_RE

Source = Literal["user", "tool", "model"]

_STABLE_RE = re.compile(r"\b(always|never|prefer|default|is|uses|policy|convention|owner|command)\b", re.I)
_EXPLICIT_RE = re.compile(r"\b(remember|important|must|do not|don't|never|always|note that)\b", re.I)
_ERROR_RE = re.compile(r"\b(\w+Error|\w+Exception|failed|traceback)\b", re.I)
_VOLATILE_RE = re.compile(r"\b(pid \d+|\d{1,2}:\d{2}(:\d{2})?|[0-9a-f]{12,}|\d+(\.\d+)? ?(ms|s)\b)", re.I)
_CHATTER_RE = re.compile(r"^\s*(thanks|thank you|ok|okay|great|sounds good|hi|hello)\b", re.I)


@dataclass
class MemoryEvent:
    """Anything the agent saw: a user turn, a tool result, or its own conclusion."""

    text: str
    source: Source
    t: float
    reward: float | None = None
    entities: list[str] = field(default_factory=list)


@dataclass
class WriteScores:
    novelty: float
    stability: float
    importance: float
    confidence: float
    scope: str


@dataclass
class WriteDecision:
    store: bool
    score: float
    scores: WriteScores
    reason: str


class MemoryWriter:
    def __init__(self, embedder: Embedder, weights: tuple[float, float, float] = (0.4, 0.35, 0.25),
                 threshold: float = 0.5, min_novelty: float = 0.1, min_confidence: float = 0.5,
                 importance_fn: Callable[[MemoryEvent], float] | None = None) -> None:
        self.embedder = embedder
        self.weights = weights  # (stability, importance, confidence)
        self.threshold = threshold
        self.min_novelty = min_novelty
        self.min_confidence = min_confidence
        self.importance_fn = importance_fn  # e.g. an LLM rating, as in Generative Agents
        self.stored: torch.Tensor = torch.zeros(0, embedder.dim)  # [M, D] vectors of stored memories

    def remember(self, text: str) -> None:
        """Tell the writer a memory now exists, so the same text is not novel again."""
        self.stored = torch.cat([self.stored, self.embedder.encode([text])])

    def score(self, event: MemoryEvent) -> WriteScores:
        text = event.text
        v = self.embedder.encode([text])[0]                                  # [D]
        novelty = 1.0 if len(self.stored) == 0 else 1.0 - float((self.stored @ v).max().clamp(min=0))

        base_stability = {"user": 0.6, "tool": 0.35, "model": 0.3}[event.source]
        stability = base_stability + 0.25 * bool(_STABLE_RE.search(text)) \
            - 0.4 * bool(TRANSIENT_RE.search(text)) - 0.25 * bool(_VOLATILE_RE.search(text)) \
            - 0.4 * bool(_CHATTER_RE.search(text))

        if self.importance_fn is not None:
            importance = self.importance_fn(event)
        else:
            importance = 0.3 + 0.3 * bool(_EXPLICIT_RE.search(text)) + 0.3 * bool(_ERROR_RE.search(text))
            if event.reward is not None:
                importance += 0.3 * abs(event.reward)

        confidence = {"user": 0.9, "tool": 0.85, "model": 0.5}[event.source]
        if HEDGE_RE.search(text):
            confidence *= 0.5

        if TRANSIENT_RE.search(text):
            scope = "session"
        elif event.entities:
            scope = "project"
        else:
            scope = "global"
        clip = lambda x: min(1.0, max(0.0, x))  # noqa: E731
        return WriteScores(clip(novelty), clip(stability), clip(importance), clip(confidence), scope)

    def should_store(self, event: MemoryEvent, edits_memory: bool = False) -> WriteDecision:
        """`edits_memory`: the event would change or retract a stored fact. Such an event
        is never "not novel", even when its wording repeats an earlier one."""
        s = self.score(event)
        ws, wi, wc = self.weights
        score = ws * s.stability + wi * s.importance + wc * s.confidence
        if s.scope == "session":
            return WriteDecision(False, score, s, "session-scoped: keep in working memory only")
        if s.novelty < self.min_novelty and not edits_memory:
            return WriteDecision(False, score, s, f"not novel (novelty {s.novelty:.2f})")
        if s.confidence < self.min_confidence:
            return WriteDecision(False, score, s, f"too uncertain (confidence {s.confidence:.2f})")
        if score < self.threshold:
            return WriteDecision(False, score, s, f"score {score:.2f} < threshold {self.threshold}")
        return WriteDecision(True, score, s, f"score {score:.2f} >= threshold {self.threshold}")