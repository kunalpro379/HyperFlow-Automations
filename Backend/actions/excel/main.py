import logging
from typing import Dict, Any
from .excel_automation import ExcelAutomationEngine

logger = logging.getLogger("ExcelAutomation")

engine = ExcelAutomationEngine()

class ExcelActionRegistry:
    @staticmethod
    def execute_action(node_data: Dict[str, Any]) -> Dict[str, Any]:
        node_type = node_data.get("type")
        payload = node_data.get("params", node_data)
        
        session_id = payload.get("sessionId", "default")
        sheet_name = payload.get("sheetName")
        
        try:
            if node_type == "excel_create_workbook":
                return engine.create_workbook(session_id=session_id)
            elif node_type == "excel_open_workbook":
                return engine.open_workbook(file_path=payload.get("filePath", ""), session_id=session_id)
            elif node_type == "excel_save_workbook":
                return engine.save_workbook(file_path=payload.get("filePath", ""), session_id=session_id)
            elif node_type == "excel_close_workbook":
                return engine.close_workbook(session_id=session_id)
            elif node_type == "excel_read_cell":
                return engine.read_cell(cell=payload.get("cell", "A1"), sheet_name=sheet_name, session_id=session_id)
            elif node_type == "excel_write_cell":
                return engine.write_cell(cell=payload.get("cell", "A1"), value=payload.get("value"), sheet_name=sheet_name, session_id=session_id)
            elif node_type == "excel_read_range":
                return engine.read_range(range_str=payload.get("range", "A1:B2"), sheet_name=sheet_name, session_id=session_id)
            elif node_type == "excel_write_range":
                data = payload.get("data", [])
                if isinstance(data, str):
                    import json
                    try: data = json.loads(data)
                    except: data = [[data]]
                return engine.write_range(start_cell=payload.get("startCell", "A1"), data=data, sheet_name=sheet_name, session_id=session_id)
            elif node_type == "excel_add_sheet":
                return engine.add_sheet(sheet_name=payload.get("sheetName", "NewSheet"), session_id=session_id)
            elif node_type == "excel_delete_sheet":
                return engine.delete_sheet(sheet_name=payload.get("sheetName", ""), session_id=session_id)
            else:
                return {"success": False, "error": f"Unknown Excel action: {node_type}"}
        except Exception as e:
            logger.error(f"Error in {node_type}: {str(e)}", exc_info=True)
            return {"success": False, "error": f"Execution error in {node_type}: {str(e)}"}
