"""
LangChain Text Splitter executor.
Splits a long string into chunks using character, recursive, or token splitting.
"""


def execute(data: dict) -> dict:
    strategy = data.get("strategy", "character")  # character | recursive | sentence
    text_input = data.get("text", "")
    chunk_size = int(data.get("chunkSize", 500))
    overlap = int(data.get("overlap", 50))
    input_context = data.get("inputContext", {})

    # Resolve dynamic variable
    if isinstance(text_input, str) and text_input.startswith("[") and text_input.endswith("]"):
        val = input_context.get(text_input[1:-1], text_input)
        if isinstance(val, dict):
            text_input = val.get("content", str(val))
        else:
            text_input = str(val)

    if not text_input:
        return {"error": "No text provided. Pass text directly or use [variable]."}

    try:
        if strategy == "character":
            chunks = []
            start = 0
            while start < len(text_input):
                end = start + chunk_size
                chunks.append(text_input[start:end])
                start = end - overlap
            return {
                "success": True,
                "output": {
                    "strategy": strategy,
                    "chunks": chunks,
                    "total_chunks": len(chunks),
                    "chunk_size": chunk_size,
                    "overlap": overlap
                }
            }

        elif strategy == "sentence":
            import re
            sentences = re.split(r"(?<=[.!?])\s+", text_input.strip())
            # Group sentences into chunks of ~chunk_size chars
            chunks, current = [], ""
            for sentence in sentences:
                if len(current) + len(sentence) > chunk_size and current:
                    chunks.append(current.strip())
                    current = sentence
                else:
                    current += " " + sentence
            if current.strip():
                chunks.append(current.strip())
            return {"success": True, "output": {"strategy": strategy, "chunks": chunks, "total_chunks": len(chunks)}}

        elif strategy == "recursive":
            # Tries to split on paragraphs, then newlines, then sentences, then chars
            separators = ["\n\n", "\n", ". ", " ", ""]
            chunks = [text_input]
            for sep in separators:
                new_chunks = []
                for chunk in chunks:
                    if len(chunk) > chunk_size and sep:
                        new_chunks.extend(chunk.split(sep))
                    else:
                        new_chunks.append(chunk)
                chunks = [c for c in new_chunks if c.strip()]
            # Merge small chunks up to chunk_size
            merged, current = [], ""
            for c in chunks:
                if len(current) + len(c) < chunk_size:
                    current += (" " if current else "") + c
                else:
                    if current:
                        merged.append(current)
                    current = c
            if current:
                merged.append(current)
            return {"success": True, "output": {"strategy": strategy, "chunks": merged, "total_chunks": len(merged)}}

        else:
            return {"error": f"Unknown strategy '{strategy}'. Use: character | sentence | recursive"}

    except Exception as e:
        return {"error": f"Text Splitter failed: {str(e)}"}
