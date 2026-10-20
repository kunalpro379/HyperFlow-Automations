"""Interval Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.interval.com'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.api_key}'}
            r=requests.get(f'{self.BASE_URL}/actions?limit=1',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_key}','Content-Type':'application/json'}
            if action=='create_action':
                nm=params.get('name','')
                desc=params.get('description','')
                d={'name':nm,'description':desc}
                r=requests.post(f'{self.BASE_URL}/actions',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_actions':
                r=requests.get(f'{self.BASE_URL}/actions',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='trigger_action':
                aid=params.get('action_id','')
                r=requests.post(f'{self.BASE_URL}/actions/{aid}/trigger',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
