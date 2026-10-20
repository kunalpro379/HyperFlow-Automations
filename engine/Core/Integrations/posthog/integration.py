"""PostHog Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
        self.api_host=c.get('api_host','https://app.posthog.com')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.api_host}/api/projects/',headers={'Authorization':f'Bearer {self.api_key}'},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_key}'}
            if action=='capture_event':
                r=requests.post(f'{self.api_host}/api/capture/',json=params.get('data',{}),headers=h,timeout=self.timeout)
                return r.json() if r.text else {'captured':True}
            elif action=='get_events':
                r=requests.get(f'{self.api_host}/api/events/',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_cohorts':
                r=requests.get(f'{self.api_host}/api/cohorts/',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_insights':
                r=requests.get(f'{self.api_host}/api/insights/',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
