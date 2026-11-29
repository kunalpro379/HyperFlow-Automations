"""Internet research tools (`web_search` and `fetch_url`) for HarnessAgents."""

from __future__ import annotations

import html
import json
import re
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

from Application.Tools.BaseTool import ToolContext, ToolError

_DEFAULT_UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36"
)
_TIMEOUT_SEC = 15


def _http_get(url: str, timeout: int = _TIMEOUT_SEC) -> tuple[str, str]:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": _DEFAULT_UA,
            "Accept": "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        charset = resp.headers.get_content_charset() or "utf-8"
        raw = resp.read(1_500_000)
        return raw.decode(charset, errors="replace"), resp.geturl()


def _strip_tags(fragment: str) -> str:
    text = re.sub(r"<[^>]+>", " ", fragment)
    text = html.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def _html_to_text(raw_html: str) -> tuple[str, str]:
    title_match = re.search(r"<title[^>]*>(.*?)</title>", raw_html, flags=re.I | re.S)
    title = _strip_tags(title_match.group(1)) if title_match else ""

    cleaned = re.sub(
        r"<(script|style|noscript|svg|head|nav|footer)[^>]*>.*?</\1>",
        " ",
        raw_html,
        flags=re.I | re.S,
    )
    cleaned = re.sub(r"<(br|hr|p|div|li|tr|h[1-6]|section|article)[^>]*>", "\n", cleaned, flags=re.I)
    text = re.sub(r"<[^>]+>", " ", cleaned)
    text = html.unescape(text)
    lines = [re.sub(r"[ \t]+", " ", ln).strip() for ln in text.splitlines()]
    compact = "\n".join(ln for ln in lines if ln)
    return title, compact


def _decode_ddg_href(href: str) -> str:
    href = html.unescape(href)
    if href.startswith("//"):
        href = "https:" + href
    parsed = urllib.parse.urlparse(href)
    if "duckduckgo.com" in parsed.netloc and parsed.path.startswith("/l/"):
        qs = urllib.parse.parse_qs(parsed.query)
        uddg = qs.get("uddg")
        if uddg:
            return uddg[0]
    return href


def _search_ddg_html(query: str, max_results: int) -> list[dict[str, str]]:
    url = f"https://html.duckduckgo.com/html/?q={urllib.parse.quote_plus(query)}"
    body, _ = _http_get(url)
    results: list[dict[str, str]] = []

    blocks = re.split(r'<div[^>]+class="[^"]*result__body[^"]*"', body)
    for block in blocks[1:]:
        link_m = re.search(
            r'<a[^>]+class="[^"]*result__a[^"]*"[^>]+href="([^"]+)"[^>]*>(.*?)</a>',
            block,
            flags=re.I | re.S,
        )
        if not link_m:
            continue
        href = _decode_ddg_href(link_m.group(1))
        title = _strip_tags(link_m.group(2))
        snip_m = re.search(
            r'<(?:a|div|span)[^>]+class="[^"]*result__snippet[^"]*"[^>]*>(.*?)</(?:a|div|span)>',
            block,
            flags=re.I | re.S,
        )
        snippet = _strip_tags(snip_m.group(1)) if snip_m else ""
        if title and href:
            results.append({"title": title, "url": href, "snippet": snippet})
        if len(results) >= max_results:
            break
    return results


def _search_ddg_instant(query: str, max_results: int) -> list[dict[str, str]]:
    url = (
        "https://api.duckduckgo.com/?q="
        + urllib.parse.quote_plus(query)
        + "&format=json&no_html=1&skip_disambig=1"
    )
    body, _ = _http_get(url)
    payload: dict[str, Any] = json.loads(body)
    results: list[dict[str, str]] = []
    abstract = str(payload.get("AbstractText") or "").strip()
    abstract_url = str(payload.get("AbstractURL") or "").strip()
    heading = str(payload.get("Heading") or query).strip()
    if abstract:
        results.append({
            "title": heading,
            "url": abstract_url or "(DuckDuckGo Instant Answer)",
            "snippet": abstract,
        })
    for topic in payload.get("RelatedTopics") or []:
        if len(results) >= max_results:
            break
        if isinstance(topic, dict) and topic.get("Text"):
            results.append({
                "title": str(topic.get("Text"))[:80],
                "url": str(topic.get("FirstURL") or ""),
                "snippet": str(topic.get("Text")),
            })
        elif isinstance(topic, dict) and isinstance(topic.get("Topics"), list):
            for sub in topic["Topics"]:
                if len(results) >= max_results:
                    break
                if isinstance(sub, dict) and sub.get("Text"):
                    results.append({
                        "title": str(sub.get("Text"))[:80],
                        "url": str(sub.get("FirstURL") or ""),
                        "snippet": str(sub.get("Text")),
                    })
    return results[:max_results]


def web_search(ctx: ToolContext, query: str, max_results: int = 6) -> str:
    """Search the public web for up-to-date documentation, APIs, errors, or solutions.

    Args:
        query: Search query string.
        max_results: Maximum number of results to return (1-12).
    """
    q = (query or "").strip()
    if not q:
        raise ToolError("query must not be empty")
    limit = max(1, min(int(max_results or 6), 12))

    errors: list[str] = []
    results: list[dict[str, str]] = []
    try:
        results = _search_ddg_html(q, limit)
    except Exception as exc:
        errors.append(f"ddg-html: {exc}")

    if not results:
        try:
            results = _search_ddg_instant(q, limit)
        except Exception as exc:
            errors.append(f"ddg-instant: {exc}")

    if not results:
        detail = f" ({'; '.join(errors)})" if errors else ""
        return f"No web results found for {q!r}{detail}. Try rephrasing or use fetch_url directly."

    lines = [f"Web search results for: {q}"]
    for i, item in enumerate(results, 1):
        lines.append(f"\n{i}. {item['title']}")
        if item.get("url"):
            lines.append(f"   URL: {item['url']}")
        if item.get("snippet"):
            lines.append(f"   Snippet: {item['snippet']}")
    lines.append("\nTip: Call fetch_url(url) to inspect full documentation or page contents.")
    return "\n".join(lines)


def fetch_url(ctx: ToolContext, url: str, max_chars: int = 8000) -> str:
    """Fetch a web page or raw text/JSON document and return readable content.

    Args:
        url: Full http:// or https:// URL to fetch.
        max_chars: Maximum characters of extracted text to return.
    """
    target = (url or "").strip()
    if not (target.startswith("http://") or target.startswith("https://")):
        raise ToolError("url must start with http:// or https://")
    budget = max(500, min(int(max_chars or 8000), 25000))
    try:
        raw, final_url = _http_get(target)
    except urllib.error.HTTPError as exc:
        raise ToolError(f"HTTP {exc.code} fetching {target}: {exc.reason}") from None
    except Exception as exc:
        raise ToolError(f"Failed to fetch {target}: {exc}") from None

    stripped = raw.lstrip()
    if stripped.startswith("{") or stripped.startswith("["):
        title, text = "", raw
    elif "<html" in raw[:1500].lower() or "<body" in raw[:4000].lower() or "</" in raw[:1500]:
        title, text = _html_to_text(raw)
    else:
        title, text = "", raw

    truncated = False
    if len(text) > budget:
        text = text[:budget].rstrip() + "\n... [truncated]"
        truncated = True

    header = [f"URL: {final_url}"]
    if title:
        header.append(f"Title: {title}")
    if truncated:
        header.append(f"(Showing first {budget} chars)")
    return "\n".join(header) + "\n\n" + text


def register_web_tools(registry) -> None:
    """Register online research tools (`web_search`, `fetch_url`)."""
    from Application.HITL.Permission import Risk

    registry.register(web_search, risk=Risk.READ)
    registry.register(fetch_url, risk=Risk.READ)
