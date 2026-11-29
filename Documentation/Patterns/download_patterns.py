"""Download full documentation for the agentic-patterns.com (Pattern2)
and ai-agents-patterns.org (Pattern3) catalogs into Documentation/Patterns/."""
import json
import os
import urllib.request

BASE = os.path.dirname(os.path.abspath(__file__))
UA = {"User-Agent": "Mozilla/5.0"}


def fetch(url: str, dest: str) -> int:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    with open(dest, "wb") as f:
        f.write(data)
    return len(data)


def main() -> None:
    # ---- Pattern2: https://www.agentic-patterns.com/ ----
    p2 = os.path.join(BASE, "Pattern2")
    p2_files = {
        "https://www.agentic-patterns.com/patterns.json": "patterns.json",
        "https://www.agentic-patterns.com/llms-full.txt": "llms-full.txt",
        "https://www.agentic-patterns.com/": "index.html",
    }
    for url, name in p2_files.items():
        try:
            n = fetch(url, os.path.join(p2, name))
            print(f"[Pattern2] {name}: {n} bytes")
        except Exception as e:
            print(f"[Pattern2] {name}: FAILED {e}")

    # Split llms-full.txt into one markdown file per pattern for readability
    llms_path = os.path.join(p2, "llms-full.txt")
    if os.path.exists(llms_path):
        text = open(llms_path, encoding="utf-8").read()
        sections = text.split("\n---\n")
        count = 0
        for sec in sections:
            lines = [l for l in sec.strip().splitlines() if l.strip()]
            if not lines or not lines[0].startswith("## "):
                continue
            title = lines[0][3:].strip()
            safe = "".join(c if c.isalnum() or c in "-_ " else "" for c in title)
            safe = safe.strip().replace(" ", "_")[:80] or f"pattern_{count}"
            with open(os.path.join(p2, f"{count + 1:02d}-{safe}.md"), "w", encoding="utf-8") as f:
                f.write(sec.strip() + "\n")
            count += 1
        print(f"[Pattern2] split into {count} per-pattern markdown files")

    # ---- Pattern3: https://ai-agents-patterns.org/en/ ----
    # Site is generated from gitlab.com/genaixw/ai-agents-design-patterns
    # (content/en/catalog.md is the full source of the English catalog).
    p3 = os.path.join(BASE, "Pattern3")
    repo = "https://gitlab.com/genaixw/ai-agents-design-patterns/-/raw/main"
    p3_files = {
        f"{repo}/content/en/catalog.md": "catalog.md",
        f"{repo}/README.md": "README.md",
        f"{repo}/README_EN.md": "README_EN.md",
        f"{repo}/LICENSE": "LICENSE",
        f"{repo}/LICENSE-CODE": "LICENSE-CODE",
        "https://ai-agents-patterns.org/en/": "index.html",
        "https://ai-agents-patterns.org/docs/en/index.html": "docs_en_index.html",
    }
    for url, name in p3_files.items():
        try:
            n = fetch(url, os.path.join(p3, name))
            print(f"[Pattern3] {name}: {n} bytes")
        except Exception as e:
            print(f"[Pattern3] {name}: FAILED {e}")


if __name__ == "__main__":
    main()
