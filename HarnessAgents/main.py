from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from Application.main import main

__all__ = ["main"]


if __name__ == "__main__":
    raise SystemExit(main())
