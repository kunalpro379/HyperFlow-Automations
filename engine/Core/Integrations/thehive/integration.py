"""TheHive Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.url=c.get('url','')
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.url}/api/case',headers={'Authorization':f'Bearer {self.api_key}'},timeout=self.timeout)
            return r.status_code in [200,401]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_key}','Content-Type':'application/json'}
            if action=='create_case':
                r=requests.post(f'{self.url}/api/case',json=params.get('data',{}),headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_cases':
                r=requests.get(f'{self.url}/api/case',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_case':
                r=requests.get(f'{self.url}/api/case/{params.get("case_id")}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_alert':
                r=requests.post(f'{self.url}/api/alert',json=params.get('data',{}),headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
