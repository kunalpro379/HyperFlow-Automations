"""ERPNext Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.base_url=c.get('base_url','')
        self.api_key=c.get('api_key','')
        self.api_secret=c.get('api_secret','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'token {self.api_key}:{self.api_secret}'}
            r=requests.get(f'{self.base_url}/api/resource/User',headers=h,timeout=self.timeout)
            return r.status_code in[200,401]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'token {self.api_key}:{self.api_secret}','Content-Type':'application/json'}
            if action=='create_document':
                dt=params.get('doc_type','')
                d=params.get('data',{})
                r=requests.post(f'{self.base_url}/api/resource/{dt}',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_documents':
                dt=params.get('doc_type','')
                r=requests.get(f'{self.base_url}/api/resource/{dt}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_document':
                dt=params.get('doc_type','')
                nm=params.get('name','')
                r=requests.get(f'{self.base_url}/api/resource/{dt}/{nm}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='update_document':
                dt=params.get('doc_type','')
                nm=params.get('name','')
                d=params.get('data',{})
                r=requests.put(f'{self.base_url}/api/resource/{dt}/{nm}',json=d,headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
