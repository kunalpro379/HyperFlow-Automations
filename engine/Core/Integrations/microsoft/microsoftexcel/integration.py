"""Microsoft Excel Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://graph.microsoft.com/v1.0'
    def __init__(self,c):
        super().__init__(c)
        self.access_token=c.get('access_token','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.access_token}'}
            r=requests.get(f'{self.BASE_URL}/me',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.access_token}','Content-Type':'application/json'}
            if action=='get_workbook':
                wid=params.get('workbook_id','')
                r=requests.get(f'{self.BASE_URL}/me/drive/items/{wid}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_worksheets':
                wid=params.get('workbook_id','')
                r=requests.get(f'{self.BASE_URL}/me/drive/items/{wid}/workbook/worksheets',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='read_table':
                wid=params.get('workbook_id','')
                sid=params.get('sheet_id','')
                tid=params.get('table_id','')
                r=requests.get(f'{self.BASE_URL}/me/drive/items/{wid}/workbook/worksheets/{sid}/tables/{tid}/rows',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='add_rows':
                wid=params.get('workbook_id','')
                sid=params.get('sheet_id','')
                tid=params.get('table_id','')
                v=params.get('values',[])
                r=requests.post(f'{self.BASE_URL}/me/drive/items/{wid}/workbook/worksheets/{sid}/tables/{tid}/rows/add',json={'values':v},headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_table':
                wid=params.get('workbook_id','')
                sid=params.get('sheet_id','')
                a=params.get('address','')
                h2={'Authorization':f'Bearer {self.access_token}'}
                r=requests.post(f'{self.BASE_URL}/me/drive/items/{wid}/workbook/worksheets/{sid}/tables/add',json={'address':a},headers=h2,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
