"""Contentful Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.contentful.com'
    def __init__(self,c):
        super().__init__(c)
        self.space_id=c.get('space_id','')
        self.token=c.get('token','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.token}'}
            r=requests.get(f'{self.BASE_URL}/spaces/{self.space_id}',headers=h,timeout=self.timeout)
            return r.status_code in[200,401]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.token}','Content-Type':'application/vnd.contentful.management.v1+json'}
            if action=='list_entries':
                r=requests.get(f'{self.BASE_URL}/spaces/{self.space_id}/entries',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_entry':
                d={'fields':params.get('fields',{})}
                r=requests.post(f'{self.BASE_URL}/spaces/{self.space_id}/entries',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='publish_entry':
                eid=params.get('entry_id','')
                r=requests.put(f'{self.BASE_URL}/spaces/{self.space_id}/entries/{eid}/published',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
