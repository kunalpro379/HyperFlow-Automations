"""Zoho"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://www.zohoapis.com/crm/v2'
    def __init__(self,c):
        super().__init__(c)
        self.token=c.get('token','')
        self.headers={'Authorization':f'Zoho-oauthtoken {self.token}','Content-Type':'application/json'}
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/users',headers=self.headers,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action.lower()=='list_contacts':
                r=requests.get(f'{self.BASE_URL}/Contacts',headers=self.headers,timeout=self.timeout)
                return r.json()
            elif action.lower()=='get_contact':
                contact_id=params.get('contact_id','')
                r=requests.get(f'{self.BASE_URL}/Contacts/{contact_id}',headers=self.headers,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
