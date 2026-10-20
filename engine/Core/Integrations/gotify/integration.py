"""Gotify Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.base_url=c.get('base_url','')
        self.token=c.get('token','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.base_url}/application',headers={'X-Gotify-Key':self.token},timeout=self.timeout)
            return r.status_code in[200,401]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='send_message':
                t=params.get('title','')
                m=params.get('message','')
                p=params.get('priority',1)
                d={'title':t,'message':m,'priority':p}
                r=requests.post(f'{self.base_url}/message?token={self.token}',json=d,timeout=self.timeout)
                return r.json()
            elif action=='list_messages':
                r=requests.get(f'{self.base_url}/message?token={self.token}',timeout=self.timeout)
                return r.json()
            elif action=='delete_message':
                mid=params.get('message_id','')
                r=requests.delete(f'{self.base_url}/message/{mid}?token={self.token}',timeout=self.timeout)
                return {'status':'deleted'} if r.status_code==200 else {'error':'Failed'}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
