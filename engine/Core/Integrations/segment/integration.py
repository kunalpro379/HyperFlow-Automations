"""Segment Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.segment.com'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/v1/workspaces',headers={'Authorization':f'Bearer {self.api_key}'},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_key}','Content-Type':'application/json'}
            if action=='track':
                r=requests.post(f'{self.BASE_URL}/v1/track',json=params.get('data',{}),headers=h,timeout=self.timeout)
                return r.json()
            elif action=='identify':
                r=requests.post(f'{self.BASE_URL}/v1/identify',json=params.get('data',{}),headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_sources':
                r=requests.get(f'{self.BASE_URL}/v1/sources',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_source':
                source_id=params.get('source_id','')
                r=requests.get(f'{self.BASE_URL}/v1/sources/{source_id}',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
