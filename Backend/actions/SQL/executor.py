import traceback
from sqlalchemy import create_engine, text, inspect
import json

class SQLExecutor:
    @staticmethod
    def execute(node_data: dict) -> dict:
        conn_string = node_data.get("connection_string", "").strip()
        operation = node_data.get("operation", "execute_script")
        
        # We might have input context variables in the connection string
        ctx = node_data.get("inputContext", {})
        if conn_string.startswith("[") and conn_string.endswith("]"):
            var_name = conn_string[1:-1]
            conn_string = ctx.get(var_name, conn_string)
            
        if not conn_string:
            return {"success": False, "error": "Connection string is required"}
            
        try:
            # We use sqlalchemy for universal DB connectivity
            if "DRIVER=" in conn_string.upper() and "SERVER=" in conn_string.upper():
                import urllib.parse
                params = urllib.parse.quote_plus(conn_string)
                engine = create_engine("mssql+pyodbc:///?odbc_connect=%s" % params)
            else:
                engine = create_engine(conn_string)
            
            with engine.connect() as conn:
                if operation == "execute_script":
                    query = node_data.get("query", "")
                    if not query:
                        return {"success": False, "error": "Query is required for execute_script"}
                    
                    result = conn.execute(text(query))
                    conn.commit()
                    
                    try:
                        rows = [dict(row._mapping) for row in result]
                        return {"success": True, "output": rows}
                    except Exception:
                        return {"success": True, "output": "Execution successful (no rows returned)"}
                        
                elif operation == "get_table_names":
                    inspector = inspect(engine)
                    tables = inspector.get_table_names()
                    return {"success": True, "output": tables}
                    
                elif operation == "get_schema":
                    table_name = node_data.get("table_name", "")
                    if not table_name:
                        return {"success": False, "error": "Table name is required for get_schema"}
                    inspector = inspect(engine)
                    columns = inspector.get_columns(table_name)
                    # Convert to serializable dict
                    for col in columns:
                        col["type"] = str(col["type"])
                    return {"success": True, "output": columns}
                    
                elif operation == "get_databases":
                    # This is DB specific, best effort for common DBs
                    dialect = engine.name.lower()
                    if dialect == "postgresql":
                        res = conn.execute(text("SELECT datname FROM pg_database;"))
                    elif dialect in ["mysql", "mariadb"]:
                        res = conn.execute(text("SHOW DATABASES;"))
                    elif dialect == "sqlite":
                        return {"success": True, "output": ["main"]}
                    elif dialect == "mssql":
                        res = conn.execute(text("SELECT name FROM sys.databases;"))
                    else:
                        return {"success": False, "error": f"get_databases not fully supported for this dialect ({dialect}) via generic adapter"}
                    
                    dbs = [row[0] for row in res]
                    return {"success": True, "output": dbs}
                    
                elif operation == "create_table":
                    table_name = node_data.get("table_name", "")
                    schema_def = node_data.get("schema_def", "") # e.g. "id INT PRIMARY KEY, name VARCHAR(50)"
                    if not table_name or not schema_def:
                        return {"success": False, "error": "table_name and schema_def are required"}
                    
                    query = f"CREATE TABLE {table_name} ({schema_def});"
                    conn.execute(text(query))
                    conn.commit()
                    return {"success": True, "output": f"Table {table_name} created successfully."}
                    
                elif operation == "create_database":
                    db_name = node_data.get("db_name", "")
                    if not db_name:
                        return {"success": False, "error": "db_name is required"}
                    
                    # Connection must be auto-commit for creating DB usually
                    with engine.execution_options(isolation_level="AUTOCOMMIT").connect() as auto_conn:
                        auto_conn.execute(text(f"CREATE DATABASE {db_name};"))
                    return {"success": True, "output": f"Database {db_name} created successfully."}
                    
                elif operation == "insert_data":
                    table_name = node_data.get("table_name", "")
                    insert_data_str = node_data.get("insert_data", "{}")
                    
                    if not table_name:
                        return {"success": False, "error": "table_name is required"}
                        
                    # parse insert_data
                    if insert_data_str.startswith("[") and insert_data_str.endswith("]"):
                        insert_data = ctx.get(insert_data_str[1:-1], {})
                    else:
                        try:
                            insert_data = json.loads(insert_data_str)
                        except:
                            return {"success": False, "error": "insert_data must be valid JSON or a context variable"}
                            
                    if isinstance(insert_data, dict):
                        # Single row
                        keys = ", ".join(insert_data.keys())
                        placeholders = ", ".join([f":{k}" for k in insert_data.keys()])
                        query = f"INSERT INTO {table_name} ({keys}) VALUES ({placeholders})"
                        conn.execute(text(query), insert_data)
                    elif isinstance(insert_data, list) and len(insert_data) > 0:
                        # Multiple rows
                        keys = ", ".join(insert_data[0].keys())
                        placeholders = ", ".join([f":{k}" for k in insert_data[0].keys()])
                        query = f"INSERT INTO {table_name} ({keys}) VALUES ({placeholders})"
                        conn.execute(text(query), insert_data)
                    else:
                        return {"success": False, "error": "Data must be a dictionary or a list of dictionaries"}
                        
                    conn.commit()
                    return {"success": True, "output": "Data inserted successfully."}
                    
                else:
                    return {"success": False, "error": f"Unknown SQL operation: {operation}"}
                    
        except Exception as e:
            return {"success": False, "error": f"SQL Error: {str(e)}\n{traceback.format_exc()}"}
