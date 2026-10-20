"""Supabase Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.url=c.get('url','')
        self.key=c.get('key','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.url}/rest/v1/',headers={'apikey':self.key},timeout=self.timeout)
            return r.status_code in [200,204]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'apikey':self.key,'Content-Type':'application/json'}
            table=params.get('table','')
            if action=='select':
                r=requests.get(f'{self.url}/rest/v1/{table}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='insert':
                r=requests.post(f'{self.url}/rest/v1/{table}',json=[params.get('data',{})],headers=h,timeout=self.timeout)
                return r.json()
            elif action=='update':
                r=requests.patch(f'{self.url}/rest/v1/{table}?id=eq.{params.get("id")}',json=params.get('data',{}),headers=h,timeout=self.timeout)
                return r.json()
            elif action=='delete':
                r=requests.delete(f'{self.url}/rest/v1/{table}?id=eq.{params.get("id")}',headers=h,timeout=self.timeout)
                return {'success':r.status_code==204}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
