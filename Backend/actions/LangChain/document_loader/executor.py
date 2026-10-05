"""
LangChain Document Loader executor.
Supports: TXT, PDF, CSV, JSON, URL (web page)
"""
import json
import re


def execute(data: dict) -> dict:
    source_type = data.get("sourceType", "txt")  # txt | pdf | csv | json | url
    source = data.get("source", "")
    chunk_size = int(data.get("chunkSize", 1000))
    input_context = data.get("inputContext", {})

    if isinstance(source, str) and source.startswith("[") and source.endswith("]"):
        source = str(input_context.get(source[1:-1], source))

    if not source:
        return {"error": "Source path or URL is required."}

    try:
        if source_type == "txt":
            with open(source, "r", encoding="utf-8", errors="ignore") as f:
                text = f.read()
            chunks = [text[i:i+chunk_size] for i in range(0, len(text), chunk_size)]
            return {"success": True, "output": {"chunks": chunks[:10], "total_chunks": len(chunks), "source": source}}

        elif source_type == "pdf":
            try:
                from pypdf import PdfReader
            except ImportError:
                return {"error": "pypdf not installed. Run: pip install pypdf"}
            reader = PdfReader(source)
            text = "\n".join(page.extract_text() or "" for page in reader.pages)
            chunks = [text[i:i+chunk_size] for i in range(0, len(text), chunk_size)]
            return {"success": True, "output": {"chunks": chunks[:10], "total_chunks": len(chunks), "pages": len(reader.pages)}}

        elif source_type == "csv":
            import csv
            rows = []
            with open(source, "r", encoding="utf-8", errors="ignore") as f:
                for row in csv.DictReader(f):
                    rows.append(dict(row))
            return {"success": True, "output": {"rows": rows[:50], "total_rows": len(rows)}}

        elif source_type == "json":
            with open(source, "r", encoding="utf-8") as f:
                data_json = json.load(f)
            return {"success": True, "output": {"data": data_json}}

        elif source_type == "url":
            import urllib.request
            with urllib.request.urlopen(source) as res:
                content = res.read().decode("utf-8", errors="ignore")
            clean = re.sub(r"<[^>]+>", " ", content)
            clean = re.sub(r"\s+", " ", clean).strip()[:5000]
            return {"success": True, "output": {"content": clean, "url": source}}

        else:
            return {"error": f"Unknown source type '{source_type}'. Use: txt | pdf | csv | json | url"}

    except FileNotFoundError:
        return {"error": f"File not found: {source}"}
    except Exception as e:
        return {"error": f"Document Loader failed: {str(e)}"}
