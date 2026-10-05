"""
Display Action — Terminal output node.
Simply echoes/formats the input variable for display in the UI.
This is a "sink" node — it doesn't chain further, it just presents data.
"""
import json
from datetime import datetime
import ctypes

def show_popup(title, message):
    try:
        # MB_TOPMOST = 0x40000, MB_ICONINFORMATION = 0x40
        ctypes.windll.user32.MessageBoxW(0, str(message), str(title), 0x40000 | 0x40)
    except Exception as e:
        print(f"Failed to show popup: {e}")


def execute(data: dict) -> dict:
    display_var = data.get("displayVar", "")
    title = data.get("title", "Output")
    format_type = data.get("formatType", "auto")  # auto | json | text | table
    input_context = data.get("inputContext", {})

    # Resolve the variable to display
    if display_var.startswith("[") and display_var.endswith("]"):
        var_name = display_var[1:-1]
        value = input_context.get(var_name)
    elif display_var:
        value = input_context.get(display_var)
    else:
        # Show entire context if no specific var chosen
        value = input_context

    if value is None:
        return {
            "success": True,
            "output": {
                "title": title,
                "content": "No data to display. Check your displayVar setting.",
                "format": "text",
                "timestamp": datetime.utcnow().isoformat() + "Z"
            }
        }

    # Auto-detect format
    if format_type == "auto":
        if isinstance(value, dict) or isinstance(value, list):
            format_type = "json"
        else:
            format_type = "text"

    # Format the content
    if format_type == "json":
        content = json.dumps(value, indent=2, ensure_ascii=False)
    elif format_type == "table" and isinstance(value, list) and value and isinstance(value[0], dict):
        # Build simple text table
        headers = list(value[0].keys())
        rows = [[str(row.get(h, "")) for h in headers] for row in value]
        col_widths = [max(len(h), max((len(r[i]) for r in rows), default=0)) for i, h in enumerate(headers)]
        sep = "-+-".join("-" * w for w in col_widths)
        header_row = " | ".join(h.ljust(col_widths[i]) for i, h in enumerate(headers))
        data_rows = [" | ".join(cell.ljust(col_widths[i]) for i, cell in enumerate(row)) for row in rows]
        content = "\n".join([header_row, sep] + data_rows)
    else:
        content = str(value)

    # Show popup
    show_popup(title, content)

    return {
        "success": True,
        "output": {
            "title": title,
            "content": content,
            "format": format_type,
            "raw": value,
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "char_count": len(content)
        }
    }
