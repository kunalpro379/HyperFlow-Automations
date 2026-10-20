from .providers.playwright_provider import execute_playwright
from .providers.firecrawl_provider import execute_firecrawl
from .providers.scrapling_provider import execute_scrapling
from .providers.crawl4ai_provider import execute_crawl4ai
from .providers.crawlee_provider import execute_crawlee

class WebScrapingActionRegistry:
    @staticmethod
    def execute_action(node_data: dict) -> dict:
        provider = node_data.get("provider", "playwright").lower()
        
        if provider == "playwright":
            return execute_playwright(node_data)
        elif provider == "firecrawl":
            return execute_firecrawl(node_data)
        elif provider == "scrapling":
            return execute_scrapling(node_data)
        elif provider == "crawl4ai":
            return execute_crawl4ai(node_data)
        elif provider == "crawlee":
            return execute_crawlee(node_data)
        else:
            raise ValueError(f"Unknown Web Scraping provider: {provider}")
