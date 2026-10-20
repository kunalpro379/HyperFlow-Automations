"""Shopify"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.shop=c.get('shop','')
        self.token=c.get('token','')
        self.base_url=f'https://{self.shop}.myshopify.com/admin/api/2023-01'
        self.headers={'X-Shopify-Access-Token':self.token,'Content-Type':'application/json'}
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.base_url}/shop.json',headers=self.headers,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            resource=params.get('resource','').lower()
            if resource=='product':return self._product(action,params)
            elif resource=='order':return self._order(action,params)
            else:return {'error':f'Unknown:{resource}'}
        except Exception as e:return {'error':str(e)}
    def _product(self,action:str,params:dict)->dict:
        if action.lower()=='list':
            r=requests.get(f'{self.base_url}/products.json',headers=self.headers,timeout=self.timeout)
            return r.json()
        elif action.lower()=='get':
            r=requests.get(f'{self.base_url}/products/{params.get("id")}.json',headers=self.headers,timeout=self.timeout)
            return r.json()
        return {'error':f'Unknown:{action}'}
    def _order(self,action:str,params:dict)->dict:
        if action.lower()=='list':
            r=requests.get(f'{self.base_url}/orders.json',headers=self.headers,timeout=self.timeout)
            return r.json()
        return {'error':f'Unknown:{action}'}
