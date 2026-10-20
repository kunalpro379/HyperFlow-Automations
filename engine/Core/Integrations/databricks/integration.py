"""Databricks Integration"""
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
            r=requests.get(f'{self.base_url}/api/2.0/clusters/list',headers=h,timeout=self.timeout)
            return r.status_code in[200,401]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.token}','Content-Type':'application/json'}
            if action=='list_clusters':
                r=requests.get(f'{self.base_url}/api/2.0/clusters/list',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='query':
                q=params.get('query','')
                d={'sql':q}
                r=requests.post(f'{self.base_url}/api/2.0/sql/execute',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_jobs':
                r=requests.get(f'{self.base_url}/api/2.0/jobs/list',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
