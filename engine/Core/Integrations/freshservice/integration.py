"""Freshservice Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.base_url=c.get('base_url','')
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.api_key}'}
            r=requests.get(f'{self.base_url}/api/v2/tickets',headers=h,timeout=self.timeout)
            return r.status_code in[200,401]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_key}','Content-Type':'application/json'}
            if action=='create_ticket':
                d={'subject':params.get('subject',''),'description':params.get('description',''),'email':params.get('email','')}
                r=requests.post(f'{self.base_url}/api/v2/tickets',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_tickets':
                r=requests.get(f'{self.base_url}/api/v2/tickets',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_ticket':
                tid=params.get('ticket_id','')
                r=requests.get(f'{self.base_url}/api/v2/tickets/{tid}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_change':
                d={'subject':params.get('subject',''),'description':params.get('description','')}
                r=requests.post(f'{self.base_url}/api/v2/changes',json=d,headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
