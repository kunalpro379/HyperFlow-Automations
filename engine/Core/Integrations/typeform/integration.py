"""Typeform"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.typeform.com'
    def __init__(self,c):
        super().__init__(c)
        self.token=c.get('token','')
        self.headers={'Authorization':f'Bearer {self.token}','Content-Type':'application/json'}
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/forms',headers=self.headers,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action.lower()=='list_forms':
                r=requests.get(f'{self.BASE_URL}/forms',headers=self.headers,timeout=self.timeout)
                return r.json()
            elif action.lower()=='get_form':
                form_id=params.get('form_id','')
                r=requests.get(f'{self.BASE_URL}/forms/{form_id}',headers=self.headers,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
