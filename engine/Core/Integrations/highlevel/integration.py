"""HighLevel Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.highlevel.com'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.api_key}'}
            r=requests.get(f'{self.BASE_URL}/crm/contacts',headers=h,timeout=self.timeout)
            return r.status_code in[200,401]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_key}','Content-Type':'application/json'}
            if action=='create_contact':
                d={'firstName':params.get('first_name',''),'lastName':params.get('last_name',''),'email':params.get('email','')}
                r=requests.post(f'{self.BASE_URL}/crm/contacts',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_contact':
                cid=params.get('contact_id','')
                r=requests.get(f'{self.BASE_URL}/crm/contacts/{cid}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='update_contact':
                cid=params.get('contact_id','')
                d=params.get('data',{})
                r=requests.put(f'{self.BASE_URL}/crm/contacts/{cid}',json=d,headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
