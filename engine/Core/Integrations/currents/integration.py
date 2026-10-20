"""Currents Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.currents.dev'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.api_key}'}
            r=requests.get(f'{self.BASE_URL}/projects',headers=h,timeout=self.timeout)
            return r.status_code in[200,401]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_key}','Content-Type':'application/json'}
            if action=='list_projects':
                r=requests.get(f'{self.BASE_URL}/projects',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_runs':
                pid=params.get('project_id','')
                r=requests.get(f'{self.BASE_URL}/projects/{pid}/runs',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_run':
                pid=params.get('project_id','')
                d={'commit_message':params.get('message','')}
                r=requests.post(f'{self.BASE_URL}/projects/{pid}/runs',json=d,headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
