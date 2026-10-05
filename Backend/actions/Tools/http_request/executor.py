"""
Tools — HTTP Request executor.
Supports GET, POST, PUT, DELETE, PATCH with headers, JSON body, and dynamic variable interpolation.
"""
import json
import requests


def execute(data: dict) -> dict:
    url = data.get("url", "")
    method = data.get("method", "GET").upper()
    headers_raw = data.get("headers", "{}")
    body_raw = data.get("body", "{}")
    timeout = int(data.get("timeout", 15))
    input_context = data.get("inputContext", {})

    # Resolve dynamic URL
    if isinstance(url, str) and url.startswith("[") and url.endswith("]"):
        url = str(input_context.get(url[1:-1], url))

    if not url:
        return {"error": "URL is required."}

    try:
        headers = json.loads(headers_raw) if isinstance(headers_raw, str) else (headers_raw or {})
    except:
        headers = {}

    try:
        body = json.loads(body_raw) if isinstance(body_raw, str) else (body_raw or {})
    except:
        body = {}

    # Resolve dynamic body values
    for k, v in list(body.items()):
        if isinstance(v, str) and v.startswith("[") and v.endswith("]"):
            body[k] = input_context.get(v[1:-1], v)

    try:
        if method == "GET":
            res = requests.get(url, headers=headers, timeout=timeout)
        elif method == "POST":
            res = requests.post(url, headers=headers, json=body, timeout=timeout)
        elif method == "PUT":
            res = requests.put(url, headers=headers, json=body, timeout=timeout)
        elif method == "PATCH":
            res = requests.patch(url, headers=headers, json=body, timeout=timeout)
        elif method == "DELETE":
            res = requests.delete(url, headers=headers, timeout=timeout)
        else:
            return {"error": f"Unsupported HTTP method '{method}'."}

        try:
            response_body = res.json()
        except:
            response_body = res.text[:5000]

        return {
            "success": True,
            "output": {
                "status_code": res.status_code,
                "ok": res.ok,
                "body": response_body,
                "headers": dict(res.headers),
                "url": url
            }
        }
    except requests.exceptions.Timeout:
        return {"error": f"Request timed out after {timeout}s"}
    except requests.exceptions.ConnectionError:
        return {"error": f"Cannot connect to {url}"}
    except Exception as e:
        return {"error": f"HTTP request failed: {str(e)}"}
