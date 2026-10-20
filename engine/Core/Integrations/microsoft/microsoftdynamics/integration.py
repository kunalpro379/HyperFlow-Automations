"""Microsoft Dynamics Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.org_url=c.get('org_url','')
        self.client_id=c.get('client_id','')
        self.client_secret=c.get('client_secret','')
        self.tenant_id=c.get('tenant_id','')
    def validate_credentials(self)->bool:
        try:
            r=requests.post(f'https://login.microsoftonline.com/{self.tenant_id}/oauth2/v2.0/token',data={'grant_type':'client_credentials','client_id':self.client_id,'client_secret':self.client_secret,'scope':f'{self.org_url}/.default'},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            r=requests.post(f'https://login.microsoftonline.com/{self.tenant_id}/oauth2/v2.0/token',data={'grant_type':'client_credentials','client_id':self.client_id,'client_secret':self.client_secret,'scope':f'{self.org_url}/.default'},timeout=self.timeout)
            tk=r.json().get('access_token','')
            h={'Authorization':f'Bearer {tk}','Content-Type':'application/json'}
            if action=='get_records':
                e=params.get('entity','')
                r=requests.get(f'{self.org_url}/api/data/v9.0/{e}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_record':
                e=params.get('entity','')
                d=params.get('data',{})
                r=requests.post(f'{self.org_url}/api/data/v9.0/{e}',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='update_record':
                e=params.get('entity','')
                rid=params.get('record_id','')
                d=params.get('data',{})
                r=requests.patch(f'{self.org_url}/api/data/v9.0/{e}({rid})',json=d,headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
