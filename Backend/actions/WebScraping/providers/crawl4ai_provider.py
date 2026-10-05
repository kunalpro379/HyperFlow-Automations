def execute_crawl4ai(node_data: dict) -> dict:
    url = node_data.get("url", "")
    if not url:
        return {"error": "Target URL is required."}
    return {"success": True, "output": f"[Crawl4AI] AI extracted data from {url}"}
