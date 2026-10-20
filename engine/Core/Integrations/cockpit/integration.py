"""Cockpit Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.base_url=c.get('base_url','')
        self.token=c.get('token','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.token}'}
            r=requests.get(f'{self.base_url}/api/collections',headers=h,timeout=self.timeout)
            return r.status_code in[200,401]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.token}','Content-Type':'application/json'}
            if action=='list_collections':
                r=requests.get(f'{self.base_url}/api/collections',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_entry':
                cn=params.get('collection_name','')
                d=params.get('data',{})
                r=requests.post(f'{self.base_url}/api/collections/{cn}/entries',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='find_entries':
                cn=params.get('collection_name','')
                flt=params.get('filter',{})
                r=requests.post(f'{self.base_url}/api/collections/{cn}/find',json=flt,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='update_entry':
                cn=params.get('collection_name','')
                eid=params.get('entry_id','')
                d=params.get('data',{})
                r=requests.patch(f'{self.base_url}/api/collections/{cn}/entries/{eid}',json=d,headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
