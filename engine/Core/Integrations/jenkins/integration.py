"""Jenkins Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.base_url=c.get('base_url','http://localhost:8080')
        self.username=c.get('username','')
        self.api_token=c.get('api_token','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.base_url}/api/json',auth=(self.username,self.api_token),timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='trigger_job':
                jn=params.get('job_name','')
                r=requests.post(f'{self.base_url}/job/{jn}/build',auth=(self.username,self.api_token),timeout=self.timeout)
                return {'triggered':r.status_code==201}
            elif action=='get_job':
                jn=params.get('job_name','')
                r=requests.get(f'{self.base_url}/job/{jn}/api/json',auth=(self.username,self.api_token),timeout=self.timeout)
                return r.json()
            elif action=='get_build':
                jn=params.get('job_name','')
                bn=params.get('build_number','')
                r=requests.get(f'{self.base_url}/job/{jn}/{bn}/api/json',auth=(self.username,self.api_token),timeout=self.timeout)
                return r.json()
            elif action=='get_queue':
                r=requests.get(f'{self.base_url}/queue/api/json',auth=(self.username,self.api_token),timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
