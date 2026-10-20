"""MailerLite Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.mailerlite.com/api/v1'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            h={'X-MailerLite-ApiKey':self.api_key}
            r=requests.get(f'{self.BASE_URL}/account',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'X-MailerLite-ApiKey':self.api_key,'Content-Type':'application/json'}
            if action=='create_subscriber':
                em=params.get('email','')
                fn=params.get('first_name','')
                ln=params.get('last_name','')
                gid=params.get('group_id','')
                d={'email':em,'name':f'{fn} {ln}'}
                r=requests.post(f'{self.BASE_URL}/subscribers',json=d,headers=h,timeout=self.timeout)
                if gid:
                    sid=r.json().get('id','')
                    requests.post(f'{self.BASE_URL}/groups/{gid}/subscribers/{sid}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_subscribers':
                gid=params.get('group_id','')
                r=requests.get(f'{self.BASE_URL}/groups/{gid}/subscribers',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_campaign':
                nm=params.get('name','')
                sb=params.get('subject','')
                bd=params.get('body','')
                d={'name':nm,'subject':sb,'html':bd}
                r=requests.post(f'{self.BASE_URL}/campaigns',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_groups':
                r=requests.get(f'{self.BASE_URL}/groups',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
