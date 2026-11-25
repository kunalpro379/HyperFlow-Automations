import asyncio
from playwright.async_api import async_playwright

async def search_earphones():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=False)
        page = await browser.new_page()
        
        # Go to Amazon India
        await page.goto("https://www.amazon.in")
        await page.wait_for_load_state("networkidle")
        
        # Search for earphones under 300
        search_box = await page.wait_for_selector("#twotabsearchtextbox")
        await search_box.fill("earphones under 300")
        await page.keyboard.press("Enter")
        await page.wait_for_load_state("networkidle")
        
        # Wait for results
        await page.wait_for_selector("[data-component-type='s-search-result']")
        
        # Extract product info
        products = await page.query_selector_all("[data-component-type='s-search-result']")
        
        results = []
        for product in products[:10]:  # Top 10 results
            try:
                # Get title
                title_elem = await product.query_selector("h2 a span")
                title = await title_elem.inner_text() if title_elem else "N/A"
                
                # Get price
                price_elem = await product.query_selector(".a-price-whole")
                price = await price_elem.inner_text() if price_elem else "N/A"
                
                # Get rating
                rating_elem = await product.query_selector("[aria-label*='stars']")
                rating = await rating_elem.get_attribute("aria-label") if rating_elem else "N/A"
                
                # Get link
                link_elem = await product.query_selector("h2 a")
                link = await link_elem.get_attribute("href") if link_elem else "N/A"
                if link and not link.startswith("http"):
                    link = "https://www.amazon.in" + link
                
                results.append({
                    "title": title.strip(),
                    "price": price.strip(),
                    "rating": rating.strip(),
                    "link": link
                })
            except Exception as e:
                print(f"Error extracting product: {e}")
                continue
        
        await browser.close()
        return results

if __name__ == "__main__":
    results = asyncio.run(search_earphones())
    for i, r in enumerate(results, 1):
        print(f"{i}. {r['title']}")
        print(f"   Price: Rs.{r['price']}")
        print(f"   Rating: {r['rating']}")
        print(f"   Link: {r['link']}")
        print()