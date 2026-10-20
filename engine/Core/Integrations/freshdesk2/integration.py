"""Freshdesk2 Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.freshdesk.com'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
        self.domain=c.get('domain','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Basic {self.api_key}'}
            r=requests.get(f'{self.BASE_URL}/api/v2/tickets',headers=h,timeout=self.timeout)
            return r.status_code in[200,401]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Basic {self.api_key}','Content-Type':'application/json'}
            if action=='get_contacts':
                r=requests.get(f'{self.BASE_URL}/api/v2/contacts',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_contact':
                d={'name':params.get('name',''),'email':params.get('email','')}
                r=requests.post(f'{self.BASE_URL}/api/v2/contacts',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='search_tickets':
                q=params.get('query','')
                r=requests.get(f'{self.BASE_URL}/api/v2/search/tickets',params={'query':q},headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
