"""
Tools — SQL Database executor.
Connects via SQLAlchemy connection string and executes SELECT/INSERT/UPDATE/DELETE queries.
"""
import json


def execute(data: dict) -> dict:
    connection_string = data.get("connectionString", "sqlite:///:memory:")
    query = data.get("query", "")
    params_raw = data.get("params", "{}")
    input_context = data.get("inputContext", {})

    # Resolve dynamic query
    if isinstance(query, str) and query.startswith("[") and query.endswith("]"):
        query = str(input_context.get(query[1:-1], query))

    if not query:
        return {"error": "SQL query is required."}

    try:
        params = json.loads(params_raw) if isinstance(params_raw, str) else (params_raw or {})
    except:
        params = {}

    try:
        from sqlalchemy import create_engine, text
        engine = create_engine(connection_string)
        with engine.connect() as conn:
            result = conn.execute(text(query), params)
            conn.commit()
            if result.returns_rows:
                rows = [dict(row._mapping) for row in result]
                return {"success": True, "output": {"rows": rows, "count": len(rows), "query": query}}
            else:
                return {"success": True, "output": {"rows_affected": result.rowcount, "query": query}}

    except ImportError:
        return {"error": "SQLAlchemy not installed. Run: pip install sqlalchemy"}
    except Exception as e:
        return {"error": f"SQL query failed: {str(e)}"}
