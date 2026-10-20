def execute_crawlee(node_data: dict) -> dict:
    url = node_data.get("url", "")
    if not url:
        return {"error": "Target URL is required."}
    return {"success": True, "output": f"[Crawlee] Successfully processed {url}"}
