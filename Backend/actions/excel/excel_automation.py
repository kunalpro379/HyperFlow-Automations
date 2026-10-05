import os
import openpyxl
from typing import Dict, Any, Optional

class ExcelAutomationEngine:
    def __init__(self):
        self.active_workbooks: Dict[str, openpyxl.Workbook] = {}

    def _get_workbook(self, session_id: str = "default") -> openpyxl.Workbook:
        if session_id not in self.active_workbooks:
            raise ValueError(f"No active Excel workbook found for session: {session_id}. Create or open one first.")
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

    def write_range(self, start_cell: str, data: list, sheet_name: Optional[str] = None, session_id: str = "default") -> Dict[str, Any]:
        wb = self._get_workbook(session_id)
        sheet = wb[sheet_name] if sheet_name else wb.active
        
        # very simple start_cell parsing (e.g. "A1")
        import re
        match = re.match(r"([A-Za-z]+)(\d+)", start_cell)
        if not match: return {"success": False, "error": "Invalid start_cell format"}
        col_str, row_str = match.groups()
        start_row = int(row_str)
        start_col = openpyxl.utils.column_index_from_string(col_str)
        
        for r_idx, row_data in enumerate(data):
            for c_idx, val in enumerate(row_data):
                sheet.cell(row=start_row + r_idx, column=start_col + c_idx, value=val)
                
        return {"success": True, "message": f"Wrote {len(data)} rows starting at {start_cell}", "sheet": sheet.title}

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
