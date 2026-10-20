"""Drift Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.drift.com'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.api_key}'}
            r=requests.get(f'{self.BASE_URL}/conversations',headers=h,timeout=self.timeout)
            return r.status_code in[200,401]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_key}','Content-Type':'application/json'}
            if action=='create_contact':
                d={'email':params.get('email',''),'name':params.get('name','')}
                r=requests.post(f'{self.BASE_URL}/contacts',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_conversations':
                r=requests.get(f'{self.BASE_URL}/conversations',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='send_message':
                cid=params.get('conversation_id','')
                msg=params.get('message','')
                d={'body':msg}
                r=requests.post(f'{self.BASE_URL}/conversations/{cid}/messages',json=d,headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
