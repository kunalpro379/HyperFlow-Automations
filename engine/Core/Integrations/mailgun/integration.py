"""Mailgun Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.domain=c.get('domain','')
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'https://api.mailgun.net/v3/{self.domain}',auth=('api',self.api_key),timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='send_email':
                fr=params.get('from_email','')
                to=params.get('to_email','')
                sb=params.get('subject','')
                tx=params.get('text','')
                d={'from':fr,'to':to,'subject':sb,'text':tx}
                cc=params.get('cc','')
                bcc=params.get('bcc','')
                if cc:d['cc']=cc
                if bcc:d['bcc']=bcc
                r=requests.post(f'https://api.mailgun.net/v3/{self.domain}/messages',auth=('api',self.api_key),data=d,timeout=self.timeout)
                return r.json()
            elif action=='get_domain_info':
                r=requests.get(f'https://api.mailgun.net/v3/{self.domain}',auth=('api',self.api_key),timeout=self.timeout)
                return r.json()
            elif action=='get_stats':
                r=requests.get(f'https://api.mailgun.net/v3/{self.domain}/stats',auth=('api',self.api_key),timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
