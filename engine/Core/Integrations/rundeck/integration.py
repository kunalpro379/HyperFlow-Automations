"""Rundeck Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.url=c.get('url','')
        self.api_key=c.get('api_key','')
        self.api_version=c.get('api_version','41')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.url}/api/{self.api_version}/system/info',headers={'X-Rundeck-Auth-Token':self.api_key},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'X-Rundeck-Auth-Token':self.api_key}
            if action=='list_projects':
                r=requests.get(f'{self.url}/api/{self.api_version}/projects',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_jobs':
                project=params.get('project','')
                r=requests.get(f'{self.url}/api/{self.api_version}/project/{project}/jobs',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='run_job':
                project=params.get('project','')
                job_id=params.get('job_id','')
                r=requests.post(f'{self.url}/api/{self.api_version}/job/{job_id}/run',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
