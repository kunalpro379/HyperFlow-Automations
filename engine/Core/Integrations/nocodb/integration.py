"""NocoDB Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.nocodb.com/v1'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
        self.base_url=c.get('base_url',self.BASE_URL)
    def validate_credentials(self)->bool:
        try:
            h={'xc-auth':self.api_key}
            r=requests.get(f'{self.base_url}/db/meta/projects',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'xc-auth':self.api_key,'Content-Type':'application/json'}
            if action=='list_records':
                tb=params.get('table_id','')
                r=requests.get(f'{self.base_url}/db/data/noco/{tb}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_record':
                tb=params.get('table_id','')
                d=params.get('data',{})
                r=requests.post(f'{self.base_url}/db/data/noco/{tb}',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='update_record':
                tb=params.get('table_id','')
                rid=params.get('record_id','')
                d=params.get('data',{})
                r=requests.patch(f'{self.base_url}/db/data/noco/{tb}/{rid}',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='delete_record':
                tb=params.get('table_id','')
                rid=params.get('record_id','')
                r=requests.delete(f'{self.base_url}/db/data/noco/{tb}/{rid}',headers=h,timeout=self.timeout)
                return {'deleted':True}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
