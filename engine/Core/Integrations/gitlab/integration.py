"""Gitlab Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.base_url=c.get('base_url','https://gitlab.com')
        self.token=c.get('token','')
    def validate_credentials(self)->bool:
        try:
            h={'PRIVATE-TOKEN':self.token}
            r=requests.get(f'{self.base_url}/api/v4/user',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'PRIVATE-TOKEN':self.token,'Content-Type':'application/json'}
            if action=='create_issue':
                pid=params.get('project_id','')
                d={'title':params.get('title',''),'description':params.get('description','')}
                r=requests.post(f'{self.base_url}/api/v4/projects/{pid}/issues',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_issues':
                pid=params.get('project_id','')
                r=requests.get(f'{self.base_url}/api/v4/projects/{pid}/issues',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_project':
                pid=params.get('project_id','')
                r=requests.get(f'{self.base_url}/api/v4/projects/{pid}',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
