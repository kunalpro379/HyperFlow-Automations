"""Perplexity Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.perplexity.ai'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/models',headers={'Authorization':f'Bearer {self.api_key}'},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_key}','Content-Type':'application/json'}
            if action=='search':
                r=requests.post(f'{self.BASE_URL}/search',json={'query':params.get('query','')},headers=h,timeout=self.timeout)
                return r.json()
            elif action=='chat':
                r=requests.post(f'{self.BASE_URL}/chat/completions',json={'model':'pplx-7b-online','messages':params.get('messages',[])},headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_models':
                r=requests.get(f'{self.BASE_URL}/models',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
