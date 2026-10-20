"""SpreadsheetFile Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def execute(self,action:str,params:dict)->dict:
        try:
            import openpyxl,csv
            fp=params.get('file_path','')
            if action=='read_excel':
                wb=openpyxl.load_workbook(fp)
                ws=wb.active
                return {'rows':[[cell.value for cell in row] for row in ws.iter_rows()]}
            elif action=='read_csv':
                with open(fp,'r') as f:
                    reader=csv.reader(f)
                    return {'rows':list(reader)}
            elif action=='write_excel':
                wb=openpyxl.Workbook()
                ws=wb.active
                for row in params.get('data',[]):
                    ws.append(row)
                wb.save(fp)
                return {'success':True}
            elif action=='write_csv':
                with open(fp,'w',newline='') as f:
                    writer=csv.writer(f)
                    writer.writerows(params.get('data',[]))
                return {'success':True}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
    def validate_credentials(self)->bool:return True
