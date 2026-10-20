"""QuickBooks Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://quickbooks.api.intuit.com'
    def __init__(self,c):
        super().__init__(c)
        self.realm_id=c.get('realm_id','')
        self.access_token=c.get('access_token','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/v2/company/{self.realm_id}/query',headers={'Authorization':f'Bearer {self.access_token}'},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.access_token}'}
            if action=='query':
                query=params.get('query','')
                r=requests.get(f'{self.BASE_URL}/v2/company/{self.realm_id}/query?query={query}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_invoice':
                r=requests.post(f'{self.BASE_URL}/v2/company/{self.realm_id}/invoice',json=params.get('data',{}),headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
