import traceback
from sqlalchemy import create_engine, text, inspect
import json
import decimal
import datetime

def json_serial(obj):
    """JSON serializer for objects not serializable by default json code (decimals, datetimes)."""
    if isinstance(obj, (datetime.datetime, datetime.date)):
        return obj.isoformat()
    if isinstance(obj, decimal.Decimal):
        return float(obj)
    return str(obj)

class SQLExecutor:
    @staticmethod
    def _create_engine_from_conn_str(conn_string: str):
        conn_upper = conn_string.upper()
        # Direct MSSQL ODBC format (e.g. DRIVER={...};SERVER=...;DATABASE=...)
        if "DRIVER=" in conn_upper or "SERVER=" in conn_upper:
            import urllib.parse
            # If user just gave: SERVER=localhost\SQLEXPRESS;DATABASE=Kunal_DB;Trusted_Connection=yes;
            if "DRIVER=" not in conn_upper:
                conn_string = "DRIVER={ODBC Driver 17 for SQL Server};" + conn_string
            params = urllib.parse.quote_plus(conn_string)
            return create_engine(f"mssql+pyodbc:///?odbc_connect={params}")
        elif conn_string.startswith("mssql://") or conn_string.startswith("mssql+pyodbc://"):
            return create_engine(conn_string)
        else:
            return create_engine(conn_string)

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
            # Default to local Kunal_DB on SQLEXPRESS if empty
            conn_string = "DRIVER={ODBC Driver 17 for SQL Server};SERVER=localhost\\SQLEXPRESS;DATABASE=Kunal_DB;Trusted_Connection=yes;"
            
        try:
            engine = SQLExecutor._create_engine_from_conn_str(conn_string)
            
            with engine.connect() as conn:
                if operation == "execute_script":
                    query = node_data.get("query", "")
                    if not query:
                        return {"success": False, "error": "Query is required for execute_script"}
                    
                    # Interpolate context variables inside query e.g. [invoice_no]
                    if ctx:
                        for k, v in ctx.items():
                            if isinstance(v, (str, int, float)):
                                query = query.replace(f"[{k}]", str(v)).replace(f"{{{{{k}}}}}", str(v))
                    
                    result = conn.execute(text(query))
                    
                    rows = None
                    if result.returns_rows:
                        try:
                            rows = []
                            for row in result:
                                row_dict = {}
                                for col_name, val in row._mapping.items():
                                    if isinstance(val, (datetime.datetime, datetime.date)):
                                        row_dict[col_name] = val.isoformat()
                                    elif isinstance(val, decimal.Decimal):
                                        row_dict[col_name] = float(val)
                                    else:
                                        row_dict[col_name] = val
                                rows.append(row_dict)
                        except Exception as fetch_err:
                            pass

                    conn.commit()
                    
                    if rows is not None:
                        return {"success": True, "output": rows}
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
                    for col in columns:
                        col["type"] = str(col["type"])
                    return {"success": True, "output": columns}

                elif operation == "get_databases":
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
                        return {"success": False, "error": f"get_databases not fully supported for this dialect ({dialect})"}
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
