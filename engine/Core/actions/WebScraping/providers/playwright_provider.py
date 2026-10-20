def execute_playwright(node_data: dict) -> dict:
    url = node_data.get("url", "")
    if not url:
        return {"error": "Target URL is required."}
    
    try:
        from playwright.async_api import async_playwright
        import asyncio
        import threading
    except ImportError:
        return {"error": "Playwright is not installed. Please run: 'pip install playwright' and then 'playwright install' in your Backend folder."}
        
    async def run_scrape(target_url):
        async with async_playwright() as p:
            browser = await p.chromium.launch(headless=True)
            page = await browser.new_page()
            await page.goto(target_url, wait_until="networkidle", timeout=15000)
            title = await page.title()
            text_content = await page.evaluate("() => document.body.innerText")
            await browser.close()
            return title, text_content

    try:
        result_dict = {}
        
        def worker():
            try:
                title, content = asyncio.run(run_scrape(url))
                result_dict['title'] = title
                result_dict['content'] = content
            except Exception as e:
                result_dict['error'] = str(e)
                
        # Always run in a dedicated thread to completely avoid asyncio loop conflicts with FastAPI
        t = threading.Thread(target=worker)
        t.start()
        t.join()
        
        if 'error' in result_dict:
            raise Exception(result_dict['error'])
            
        title = result_dict.get('title', '')
        text_content = result_dict.get('content', '')
        
        if text_content and len(text_content) > 5000:
            text_content = text_content[:5000] + "... (truncated)"
            
        return {
            "success": True, 
            "output": {
                "title": title,
                "content": text_content.strip() if text_content else "No visible text found.",
                "url": url
            }
        }
    except Exception as e:
        return {"error": f"Playwright Scraping Error: {str(e)}"}
