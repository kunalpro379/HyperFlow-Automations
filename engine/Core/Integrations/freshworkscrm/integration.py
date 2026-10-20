"""FreshworksCRM Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.freshworks.com'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            h={'X-API-KEY':self.api_key}
            r=requests.get(f'{self.BASE_URL}/crm/sales/contacts',headers=h,timeout=self.timeout)
            return r.status_code in[200,401]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'X-API-KEY':self.api_key,'Content-Type':'application/json'}
            if action=='create_contact':
                d={'first_name':params.get('first_name',''),'last_name':params.get('last_name',''),'emails':[{'value':params.get('email','')}]}
                r=requests.post(f'{self.BASE_URL}/crm/sales/contacts',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_contacts':
                r=requests.get(f'{self.BASE_URL}/crm/sales/contacts',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_contact':
                cid=params.get('contact_id','')
                r=requests.get(f'{self.BASE_URL}/crm/sales/contacts/{cid}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_deal':
                d={'title':params.get('title',''),'value':params.get('value',0),'currency':params.get('currency','USD')}
                r=requests.post(f'{self.BASE_URL}/crm/sales/deals',json=d,headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
