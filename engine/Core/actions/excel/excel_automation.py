import os
import openpyxl
from typing import Dict, Any, Optional

class ExcelAutomationEngine:
    def __init__(self):
        self.active_workbooks: Dict[str, openpyxl.Workbook] = {}

    def _get_workbook(self, session_id: str = "default") -> openpyxl.Workbook:
        if session_id not in self.active_workbooks:
            # Auto-create instead of failing
            self.create_workbook(session_id)
        return self.active_workbooks[session_id]

    def create_workbook(self, session_id: str = "default") -> Dict[str, Any]:
        wb = openpyxl.Workbook()
        self.active_workbooks[session_id] = wb
        return {"success": True, "message": f"Created new workbook (session: {session_id})"}

    def open_workbook(self, file_path: str, session_id: str = "default") -> Dict[str, Any]:
        if not os.path.exists(file_path):
            return {"success": False, "error": f"File not found: {file_path}"}
        try:
            wb = openpyxl.load_workbook(file_path)
            self.active_workbooks[session_id] = wb
            return {"success": True, "message": f"Opened workbook: {file_path}", "sheets": wb.sheetnames}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def save_workbook(self, file_path: str, session_id: str = "default") -> Dict[str, Any]:
        wb = self._get_workbook(session_id)
        try:
            # If 'Sheet' is empty and 'Products' exists, remove 'Sheet' and make 'Products' active
            if "Products" in wb.sheetnames:
                if "Sheet" in wb.sheetnames and wb["Sheet"].max_row <= 1 and wb["Sheet"].cell(1, 1).value is None:
                    del wb["Sheet"]
                wb.active = wb["Products"]

            # Create directories if they don't exist
            os.makedirs(os.path.dirname(os.path.abspath(file_path)), exist_ok=True)
            wb.save(file_path)
            return {"success": True, "message": f"Saved workbook to: {file_path}"}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def close_workbook(self, session_id: str = "default") -> Dict[str, Any]:
        if session_id in self.active_workbooks:
            wb = self.active_workbooks.pop(session_id)
            wb.close()
            return {"success": True, "message": f"Closed workbook (session: {session_id})"}
        return {"success": True, "message": "No active workbook to close."}

    def read_cell(self, cell: str, sheet_name: Optional[str] = None, session_id: str = "default") -> Dict[str, Any]:
        wb = self._get_workbook(session_id)
        sheet = wb[sheet_name] if sheet_name else wb.active
        val = sheet[cell].value
        return {"success": True, "value": val, "cell": cell, "sheet": sheet.title}

    def write_cell(self, cell: str, value: Any, sheet_name: Optional[str] = None, session_id: str = "default") -> Dict[str, Any]:
        wb = self._get_workbook(session_id)
        sheet = wb[sheet_name] if sheet_name else wb.active
        sheet[cell] = value
        return {"success": True, "message": f"Wrote '{value}' to {cell}", "sheet": sheet.title}

    def read_range(self, range_str: str, sheet_name: Optional[str] = None, session_id: str = "default") -> Dict[str, Any]:
        wb = self._get_workbook(session_id)
        sheet = wb[sheet_name] if sheet_name else wb.active
        data = []
        for row in sheet[range_str]:
            data.append([cell.value for cell in row])
        return {"success": True, "data": data, "range": range_str, "sheet": sheet.title}

    def write_range(self, start_cell: str, data: Any, sheet_name: Optional[str] = None, session_id: str = "default") -> Dict[str, Any]:
        wb = self._get_workbook(session_id)
        if sheet_name and sheet_name not in wb.sheetnames:
            wb.create_sheet(title=sheet_name)
        sheet = wb[sheet_name] if sheet_name else wb.active
        
        # Format input data if needed
        rows_to_write = []
        if isinstance(data, str):
            import json, re
            trimmed = data.strip()
            # Try JSON parsing
            try:
                parsed_json = json.loads(trimmed)
                if isinstance(parsed_json, list):
                    data = parsed_json
                elif isinstance(parsed_json, dict):
                    data = [parsed_json]
            except Exception:
                # Check if it contains a Markdown Table
                lines = [l.strip() for l in trimmed.split('\n') if l.strip()]
                table_lines = [l for l in lines if l.startswith('|') and l.endswith('|')]
                if len(table_lines) >= 2:
                    parsed_rows = []
                    for tl in table_lines:
                        # Skip delimiter line like |:---|:---|
                        if re.match(r'^\|[\s\-:]+(\|[\s\-:]+)+\|$', tl):
                            continue
                        cells = [c.strip() for c in tl.strip('|').split('|')]
                        parsed_rows.append(cells)
                    if parsed_rows:
                        data = parsed_rows
                else:
                    data = [[data]]

        if isinstance(data, list):
            for item in data:
                if isinstance(item, list):
                    rows_to_write.append(item)
                elif isinstance(item, dict):
                    rows_to_write.append(list(item.values()))
                else:
                    rows_to_write.append([item])
        elif isinstance(data, dict):
            rows_to_write.append(list(data.values()))
        else:
            rows_to_write.append([data])

        import re
        match = re.match(r"([A-Za-z]+)(\d+)", start_cell)
        if not match:
            start_row = (sheet.max_row + 1) if sheet.max_row and sheet.cell(sheet.max_row, 1).value is not None else 1
            start_col = 1
        else:
            col_str, row_str = match.groups()
            explicit_row = int(row_str)
            # If start_cell is A1 and sheet already has data from a previous iteration, append to bottom
            if explicit_row == 1 and sheet.max_row and sheet.cell(sheet.max_row, 1).value is not None:
                start_row = sheet.max_row + 1
            else:
                start_row = explicit_row
            start_col = openpyxl.utils.column_index_from_string(col_str)
        
        for r_idx, row_data in enumerate(rows_to_write):
            for c_idx, val in enumerate(row_data):
                sheet.cell(row=start_row + r_idx, column=start_col + c_idx, value=str(val) if isinstance(val, (dict, list)) else val)
                
        return {"success": True, "message": f"Wrote {len(rows_to_write)} rows starting at row {start_row}", "sheet": sheet.title}

    def add_sheet(self, sheet_name: str, session_id: str = "default") -> Dict[str, Any]:
        wb = self._get_workbook(session_id)
        wb.create_sheet(title=sheet_name)
        return {"success": True, "message": f"Added sheet: {sheet_name}"}

    def delete_sheet(self, sheet_name: str, session_id: str = "default") -> Dict[str, Any]:
        wb = self._get_workbook(session_id)
        if sheet_name in wb.sheetnames:
            del wb[sheet_name]
            return {"success": True, "message": f"Deleted sheet: {sheet_name}"}
        return {"success": False, "error": f"Sheet '{sheet_name}' not found."}
