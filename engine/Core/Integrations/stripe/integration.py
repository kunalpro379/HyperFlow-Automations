"""Stripe"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.stripe.com/v1'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
        self.auth=('',self.api_key)
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/account',auth=self.auth,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            r=params.get('resource','').lower()
            if r=='customer':return self._customer(action,params)
            elif r=='charge':return self._charge(action,params)
            else:return {'error':f'Unknown:{r}'}
        except Exception as e:return {'error':str(e)}
    def _customer(self,action:str,params:dict)->dict:
        if action.lower()=='create':
            r=requests.post(f'{self.BASE_URL}/customers',auth=self.auth,data={'email':params.get('email'),'name':params.get('name')},timeout=self.timeout)
            return r.json() if r.status_code==200 else {'error':r.text}
        elif action.lower()=='list':
            r=requests.get(f'{self.BASE_URL}/customers',auth=self.auth,timeout=self.timeout)
            return r.json()
        return {'error':f'Unknown:{action}'}
    def _charge(self,action:str,params:dict)->dict:
        if action.lower()=='create':
            r=requests.post(f'{self.BASE_URL}/charges',auth=self.auth,data={'amount':params.get('amount'),'currency':params.get('currency','usd'),'source':params.get('source')},timeout=self.timeout)
            return r.json() if r.status_code==200 else {'error':r.text}
        return {'error':f'Unknown:{action}'}
