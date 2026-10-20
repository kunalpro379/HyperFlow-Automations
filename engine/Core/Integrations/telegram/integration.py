"""Telegram"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.token=c.get('token','')
        self.base_url=f'https://api.telegram.org/bot{self.token}'
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.base_url}/getMe',timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action.lower()=='send_message':
                r=requests.post(f'{self.base_url}/sendMessage',json={'chat_id':params.get('chat_id'),'text':params.get('text')},timeout=self.timeout)
                return r.json()
            elif action.lower()=='get_me':
                r=requests.get(f'{self.base_url}/getMe',timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
