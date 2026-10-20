import os
import re
import asyncio
import threading
from urllib.parse import urlparse

def execute_scrapling(node_data: dict) -> dict:
    url = node_data.get("url", "")
    if not url:
        return {"error": "Target URL is required."}
    
    try:
        from bs4 import BeautifulSoup
        import markdownify
        from playwright.async_api import async_playwright
        
        async def fetch_html():
            async with async_playwright() as p:
                browser = await p.chromium.launch(headless=True)
                page = await browser.new_page()
                # Wait for network idle to ensure JS has rendered
                await page.goto(url, wait_until="networkidle", timeout=30000)
                html = await page.content()
                await browser.close()
                return html

        result_dict = {}
        def worker():
            try:
                result_dict['html'] = asyncio.run(fetch_html())
            except Exception as e:
                result_dict['error'] = str(e)
                
        t = threading.Thread(target=worker)
        t.start()
        t.join()
        
        if 'error' in result_dict:
            raise Exception(result_dict['error'])
            
        html = result_dict['html']
        soup = BeautifulSoup(html, 'html.parser')
        
        # Remove script and style elements
        for script in soup(["script", "style", "noscript"]):
            script.extract()
            
        md_text = markdownify.markdownify(str(soup), heading_style="ATX").strip()
        
        # Write to local file
        domain = urlparse(url).netloc
        filename = f"scraped_{domain}.md"
        filename = re.sub(r'[^a-zA-Z0-9_\-\.]', '_', filename)
        
        workflow_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
        file_path = os.path.join(workflow_dir, filename)
        
        with open(file_path, "w", encoding="utf-8") as f:
            f.write(md_text)
            
        return {
            "success": True, 
            "output": f"Successfully scraped {url} and saved locally to {filename}", 
            "markdown": md_text
        }
        
    except Exception as e:
        return {"error": f"Scrapling Failed: {str(e)}"}
