"""Okta Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.domain=c.get('domain','')
        self.api_token=c.get('api_token','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'https://{self.domain}/api/v1/users',headers={'Authorization':f'Bearer {self.api_token}'},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_token}','Content-Type':'application/json'}
            if action=='list_users':
                r=requests.get(f'https://{self.domain}/api/v1/users?limit={params.get("limit",20)}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_user':
                user_id=params.get('user_id','')
                r=requests.get(f'https://{self.domain}/api/v1/users/{user_id}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_user':
                r=requests.post(f'https://{self.domain}/api/v1/users',json=params.get('data',{}),headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_groups':
                r=requests.get(f'https://{self.domain}/api/v1/groups',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
