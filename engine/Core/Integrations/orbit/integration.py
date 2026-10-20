"""Orbit Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://app.orbit.love/api/v1'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
        self.workspace_id=c.get('workspace_id','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/members',headers={'Authorization':f'Bearer {self.api_key}'},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_key}','Content-Type':'application/json'}
            if action=='list_members':
                r=requests.get(f'{self.BASE_URL}/members?limit={params.get("limit",20)}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_member':
                member_id=params.get('member_id','')
                r=requests.get(f'{self.BASE_URL}/members/{member_id}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_activity':
                r=requests.post(f'{self.BASE_URL}/activities',json=params.get('data',{}),headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_activities':
                r=requests.get(f'{self.BASE_URL}/activities',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
