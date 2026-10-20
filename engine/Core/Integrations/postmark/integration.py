"""Postmark Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.postmarkapp.com'
    def __init__(self,c):
        super().__init__(c)
        self.api_token=c.get('api_token','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/deliverystats',headers={'X-Postmark-Server-Token':self.api_token},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'X-Postmark-Server-Token':self.api_token,'Content-Type':'application/json'}
            if action=='send_email':
                r=requests.post(f'{self.BASE_URL}/email',json=params.get('data',{}),headers=h,timeout=self.timeout)
                return r.json()
            elif action=='send_batch':
                r=requests.post(f'{self.BASE_URL}/email/batch',json={'Messages':params.get('messages',[])},headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_stats':
                r=requests.get(f'{self.BASE_URL}/stats/outbound',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_bounces':
                r=requests.get(f'{self.BASE_URL}/bounces',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
