from __future__ import annotations

import re
from dataclasses import dataclass, field
from pathlib import Path

from Application.LLM.Model import ModelProvider

_FILE_BLOCK = re.compile(
    r'<file\s+name="([^"]+\.md)"[^>]*>(.*?)</file>', re.S | re.I)
_NAME_OK = re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]*\.md")

_MAX_FILE = 20_000
_MAX_ROLLOUT = 6_000
_MAX_DELIVERABLE = 4_000
_MAX_POOL_ITEM = 2_500
_MAX_TOTAL = 120_000


@dataclass
class ProposalReply:
    text: str
    edited: list[str] = field(default_factory=list)


def _clip(text: str, limit: int) -> str:
    text = text.strip()
    return text if len(text) <= limit else text[:limit] + "\n…[truncated]"


def _read(path: Path, limit: int) -> str:
    try:
        return _clip(path.read_text(encoding="utf-8", errors="replace"), limit)
    except OSError:
        return ""


def gather_evidence(context_dir: Path) -> str:
    """Inline the evidence directory into prompt text — the proposer model
    has no tools, so everything it needs must be in the message."""
    parts: list[str] = []
    total = 0

    def add(section: str, text: str) -> None:
        nonlocal total
        if not text or total >= _MAX_TOTAL:
            return
        block = f"\n## {section}\n{text}"
        parts.append(block)
        total += len(block)

    add("Task", _read(context_dir / "task.md", 4_000))

    harness_dir = context_dir / "harness"
    if harness_dir.is_dir():
        for path in sorted(harness_dir.glob("*.md")):
            add(f"Harness file: {path.name}", _read(path, _MAX_FILE))

    rollouts = context_dir / "rollouts"
    if rollouts.is_dir():
        for path in sorted(rollouts.glob("*.md")):
            add(f"Trajectory: {path.stem}", _read(path, _MAX_ROLLOUT))

    deliverables = context_dir / "deliverables"
    if deliverables.is_dir():
        for path in sorted(deliverables.glob("*.md")):
            add(f"Deliverable: {path.stem}", _read(path, _MAX_DELIVERABLE))

    decisions = context_dir / "decisions"
    if decisions.is_dir():
        for path in sorted(decisions.glob("*.md")):
            add(f"Prior decision: {path.stem}", _read(path, 4_000))

    pool = context_dir / "pool"
    if pool.is_dir():
        for cand in sorted(pool.iterdir()):
            if not cand.is_dir():
                continue
            add(f"Pool candidate: {cand.name}",
                "harness files: " + ", ".join(
                    p.name for p in (cand / "harness").glob("*.md"))
                if (cand / "harness").is_dir() else "")
            add(f"Pool rollout: {cand.name}",
                _read(cand / "rollout.md", _MAX_POOL_ITEM))
            add(f"Pool deliverable: {cand.name}",
                _read(cand / "deliverable.md", _MAX_POOL_ITEM))

    library = context_dir / "library"
    if library.is_dir():
        for path in sorted(library.rglob("*.md"))[:20]:
            add(f"Library: {path.relative_to(library)}",
                _read(path, _MAX_POOL_ITEM))

    return "\n".join(parts)


class ModelProposer:
    def __init__(self, model: ModelProvider):
        self.model = model

    def call(self, mission: str, context_dir: Path, label: str) -> ProposalReply:
        evidence = gather_evidence(context_dir)
        instruction = (
            "You are proposing an edit to the Hyperflow harness. You have no "
            "tools — everything you need is inline below.\n\n"
            "OUTPUT CONTRACT — follow exactly:\n"
            "1. For every harness file you change or create, emit one block:\n"
            "   <file name=\"FileName.md\">\n"
            "   ...the COMPLETE new file content...\n"
            "   </file>\n"
            "   Only .md files are allowed. Emit the full file, not a diff.\n"
            "2. End with exactly one <notes>...</notes> block explaining each "
            "change and the trajectory evidence behind it.\n"
            "3. If no change is justified, emit no <file> blocks and say why "
            "in <notes>.\n\n"
            + mission
            + "\n\n## Evidence\n"
            + evidence
        )
        response = self.model.complete([{"role": "user", "content": instruction}], [])
        reply = ProposalReply(response.text or "")
        harness_dir = context_dir / "harness"
        harness_dir.mkdir(parents=True, exist_ok=True)
        for name, content in _FILE_BLOCK.findall(reply.text):
            if not _NAME_OK.fullmatch(name):
                continue
            (harness_dir / name).write_text(content.strip() + "\n",
                                             encoding="utf-8")
            reply.edited.append(name)
        return reply
