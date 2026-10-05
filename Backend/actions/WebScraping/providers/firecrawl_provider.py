def execute_firecrawl(node_data: dict) -> dict:
    url = node_data.get("url", "")
    api_key = node_data.get("apiKey", "")
    if not url:
        return {"error": "Target URL is required."}
    if not api_key:
        return {"error": "Firecrawl API Key is required."}
    # Mock implementation
    return {"success": True, "output": f"[Firecrawl] Successfully crawled {url} using API Key."}
