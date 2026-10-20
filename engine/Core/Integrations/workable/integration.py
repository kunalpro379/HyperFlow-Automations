"""Workable Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.workable.com/v1'
    def __init__(self,c):
        super().__init__(c)
        self.token=c.get('token','')
        self.company=c.get('company','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/jobs',headers={'Authorization':f'Bearer {self.token}'},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.token}'}
            if action=='list_jobs':
                r=requests.get(f'{self.BASE_URL}/jobs',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_job':
                r=requests.get(f'{self.BASE_URL}/jobs/{params.get("job_id")}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_candidates':
                r=requests.get(f'{self.BASE_URL}/jobs/{params.get("job_id")}/candidates',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_job':
                r=requests.post(f'{self.BASE_URL}/jobs',json=params.get('data',{}),headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
