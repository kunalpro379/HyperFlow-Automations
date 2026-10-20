"""Pushover Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.pushover.net/1'
    def __init__(self,c):
        super().__init__(c)
        self.api_token=c.get('api_token','')
        self.user_key=c.get('user_key','')
    def validate_credentials(self)->bool:
        try:
            r=requests.post(f'{self.BASE_URL}/users/validate.json',data={'token':self.api_token,'user':self.user_key},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='send_message':
                data={'token':self.api_token,'user':self.user_key,'message':params.get('message',''),'title':params.get('title','')}
                r=requests.post(f'{self.BASE_URL}/messages.json',data=data,timeout=self.timeout)
                return r.json()
            elif action=='send_alert':
                data={'token':self.api_token,'user':self.user_key,'message':params.get('message',''),'priority':params.get('priority',1),'retry':params.get('retry',30),'expire':params.get('expire',3600)}
                r=requests.post(f'{self.BASE_URL}/messages.json',data=data,timeout=self.timeout)
                return r.json()
            elif action=='get_receipt':
                receipt_id=params.get('receipt_id','')
                r=requests.get(f'{self.BASE_URL}/receipts/{receipt_id}.json',params={'token':self.api_token},timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
