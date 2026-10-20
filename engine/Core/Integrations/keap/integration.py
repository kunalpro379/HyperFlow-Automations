"""Keap Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.infusionsoft.com/crm/rest/v1'
    def __init__(self,c):
        super().__init__(c)
        self.access_token=c.get('access_token','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.access_token}'}
            r=requests.get(f'{self.BASE_URL}/contact?limit=1',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.access_token}','Content-Type':'application/json'}
            if action=='create_contact':
                em=params.get('email','')
                fn=params.get('first_name','')
                ln=params.get('last_name','')
                d={'email_addresses':[{'email':em}],'first_name':fn,'last_name':ln}
                r=requests.post(f'{self.BASE_URL}/contact',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_contact':
                cid=params.get('contact_id','')
                r=requests.get(f'{self.BASE_URL}/contact/{cid}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_contacts':
                r=requests.get(f'{self.BASE_URL}/contact',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
