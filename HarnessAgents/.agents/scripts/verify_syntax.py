"""Deterministic syntax check helper for .agents/scripts."""
import py_compile
import sys
from pathlib import Path


def verify_python_files(root: str = ".") -> int:
    errors = 0
    for path in Path(root).rglob("*.py"):
        if "__pycache__" in path.parts or "node_modules" in path.parts:
            continue
        try:
            py_compile.compile(str(path), doraise=True)
        except py_compile.PyCompileError as exc:
            print(f"SYNTAX ERROR: {path}: {exc}", file=sys.stderr)
            errors += 1
    return 1 if errors else 0


if __name__ == "__main__":
    target = sys.argv[1] if len(sys.argv) > 1 else "."
    raise SystemExit(verify_python_files(target))
