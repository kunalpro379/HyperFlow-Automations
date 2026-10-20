"""Coda Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://coda.io/apis/v1'
    def __init__(self,c):
        super().__init__(c)
        self.token=c.get('token','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.token}'}
            r=requests.get(f'{self.BASE_URL}/docs',headers=h,timeout=self.timeout)
            return r.status_code in[200,401]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.token}','Content-Type':'application/json'}
            if action=='list_docs':
                r=requests.get(f'{self.BASE_URL}/docs',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_doc':
                did=params.get('doc_id','')
                r=requests.get(f'{self.BASE_URL}/docs/{did}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_tables':
                did=params.get('doc_id','')
                r=requests.get(f'{self.BASE_URL}/docs/{did}/tables',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='insert_row':
                did=params.get('doc_id','')
                tid=params.get('table_id','')
                d={'rows':[{'cells':[{'value':v} for v in params.get('values',[])]}]}
                r=requests.post(f'{self.BASE_URL}/docs/{did}/tables/{tid}/rows',json=d,headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
