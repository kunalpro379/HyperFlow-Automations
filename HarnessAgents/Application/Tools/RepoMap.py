from __future__ import annotations

import re
from pathlib import Path

from Application.ContextMgmt.Tokens import count_tokens
from .RepoSearch import SymbolIndex, index_file, iter_files


def rank_files(idx: SymbolIndex, focus: str = "") -> list[tuple[str, float]]:
    words = set(re.findall(r"\w+", focus.lower()))
    scores: dict[str, float] = {}
    for path, fs in idx.files.items():
        defined = {s.name.split(".")[-1] for s in fs.symbols}
        refs = sum(len(defined & other.names_used) for p, other in idx.files.items() if p != path)
        stem_hits = sum(w in words for w in re.findall(r"\w+", Path(path).stem.lower()))
        named = sum(n.lower() in words for n in defined)
        scores[path] = refs + 5 * (named + stem_hits)
    return sorted(scores.items(), key=lambda kv: (-kv[1], kv[0]))


def render_file(fs) -> str:
    lines = [fs.path]
    symbols = sorted(fs.symbols, key=lambda s: s.line)
    for i, s in enumerate(symbols):
        branch = " └ " if i == len(symbols) - 1 else " ├ "
        lines.append(f" {branch}{s.signature}")
    if not symbols:
        lines.append(" (no symbols)")
    return "\n".join(lines)


def build_repo_map(root: Path, max_tokens: int = 1024, focus: str = "") -> str:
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
