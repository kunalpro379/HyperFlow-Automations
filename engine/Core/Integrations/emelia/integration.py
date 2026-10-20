"""Emelia Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.emelia.io'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.api_key}'}
            r=requests.get(f'{self.BASE_URL}/user',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_key}','Content-Type':'application/json'}
            if action=='create_campaign':
                d={'name':params.get('name',''),'subject':params.get('subject',''),'body':params.get('body','')}
                r=requests.post(f'{self.BASE_URL}/campaigns',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_campaigns':
                r=requests.get(f'{self.BASE_URL}/campaigns',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='start_campaign':
                cid=params.get('campaign_id','')
                r=requests.post(f'{self.BASE_URL}/campaigns/{cid}/start',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
