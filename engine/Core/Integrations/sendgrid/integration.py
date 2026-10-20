"""SendGrid Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.sendgrid.com/v3'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/mail_settings',headers={'Authorization':f'Bearer {self.api_key}'},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_key}','Content-Type':'application/json'}
            if action=='send_email':
                r=requests.post(f'{self.BASE_URL}/mail/send',json=params.get('data',{}),headers=h,timeout=self.timeout)
                return {'success':r.status_code==202}
            elif action=='list_contacts':
                r=requests.get(f'{self.BASE_URL}/marketing/contacts',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='add_contact':
                r=requests.put(f'{self.BASE_URL}/marketing/contacts',json={'contacts':[params.get('contact',{})]},headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_stats':
                r=requests.get(f'{self.BASE_URL}/stats',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
