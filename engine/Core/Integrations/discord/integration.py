"""Discord Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://discordapp.com/api'
    def __init__(self,c):
        super().__init__(c)
        self.token=c.get('token','')
        self.webhook_url=c.get('webhook_url','')
    def validate_credentials(self)->bool:
        try:
            if self.webhook_url:
                r=requests.post(self.webhook_url,json={'content':'test'},timeout=self.timeout)
                return r.status_code in[200,204,401]
            return False
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='send_message':
                m=params.get('message','')
                d={'content':m}
                r=requests.post(self.webhook_url,json=d,timeout=self.timeout)
                return {'status':'sent'} if r.status_code==204 else {'error':'Failed'}
            elif action=='send_embed':
                t=params.get('title','')
                desc=params.get('description','')
                d={'embeds':[{'title':t,'description':desc}]}
                r=requests.post(self.webhook_url,json=d,timeout=self.timeout)
                return {'status':'sent'} if r.status_code==204 else {'error':'Failed'}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
