"""Iterable Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.iterable.com/api'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/users/byEmail?email=test@example.com&api_key={self.api_key}',timeout=self.timeout)
            return r.status_code in[200,400]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='upsert_user':
                em=params.get('email','')
                d={'email':em,'dataFields':params.get('data_fields',{})}
                r=requests.post(f'{self.BASE_URL}/users/upsert?api_key={self.api_key}',json=d,timeout=self.timeout)
                return r.json()
            elif action=='track_event':
                em=params.get('email','')
                evt=params.get('event_name','')
                d={'email':em,'eventName':evt,'dataFields':params.get('data_fields',{})}
                r=requests.post(f'{self.BASE_URL}/events/track?api_key={self.api_key}',json=d,timeout=self.timeout)
                return r.json()
            elif action=='send_email':
                em=params.get('email','')
                tmpid=params.get('template_id','')
                d={'email':em,'templateId':tmpid}
                r=requests.post(f'{self.BASE_URL}/email/send?api_key={self.api_key}',json=d,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
