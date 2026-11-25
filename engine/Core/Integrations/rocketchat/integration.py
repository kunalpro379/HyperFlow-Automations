"""RocketChat Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.url=c.get('url','')
        self.user=c.get('user','')
        self.password=c.get('password','')
        self.auth_token=c.get('auth_token','')
        self.user_id=c.get('user_id','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.url}/api/v1/me',headers={'X-Auth-Token':self.auth_token,'X-User-Id':self.user_id},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'X-Auth-Token':self.auth_token,'X-User-Id':self.user_id,'Content-Type':'application/json'}
            if action=='send_message':
                r=requests.post(f'{self.url}/api/v1/chat.postMessage',json={'channel':params.get('channel',''),'text':params.get('text','')},headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_channels':
                r=requests.get(f'{self.url}/api/v1/channels.list',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_users':
                r=requests.get(f'{self.url}/api/v1/users.list',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
