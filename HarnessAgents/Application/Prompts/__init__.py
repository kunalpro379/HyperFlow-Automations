from pathlib import Path

_INSTRUCTIONS_PATH = Path(__file__).with_name("SystemInstructions.md")


def load_instructions() -> str:
    return _INSTRUCTIONS_PATH.read_text(encoding="utf-8").strip()


def load_prompt(name: str) -> str:
    return (Path(__file__).with_name(name)).read_text(encoding="utf-8").strip()
