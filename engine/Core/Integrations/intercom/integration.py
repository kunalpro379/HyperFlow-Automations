"""Intercom Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.intercom.io'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.api_key}','Accept':'application/json'}
            r=requests.get(f'{self.BASE_URL}/users?limit=1',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_key}','Accept':'application/json','Content-Type':'application/json'}
            if action=='create_user':
                em=params.get('email','')
                nm=params.get('name','')
                d={'email':em,'name':nm}
                r=requests.post(f'{self.BASE_URL}/contacts',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_users':
                r=requests.get(f'{self.BASE_URL}/users',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='send_message':
                uid=params.get('user_id','')
                msg=params.get('message','')
                d={'message_type':'inapp','body':msg,'from':{'type':'admin','id':'1'}}
                r=requests.post(f'{self.BASE_URL}/conversations/open',json=d,headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
