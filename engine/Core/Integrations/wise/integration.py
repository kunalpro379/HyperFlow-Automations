"""Wise Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.wise.com'
    def __init__(self,c):
        super().__init__(c)
        self.token=c.get('token','')
        self.profile_id=c.get('profile_id','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/v1/profiles',headers={'Authorization':f'Bearer {self.token}'},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.token}'}
            if action=='list_accounts':
                r=requests.get(f'{self.BASE_URL}/v1/borderless-accounts?profileId={self.profile_id}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_transfer':
                r=requests.post(f'{self.BASE_URL}/v1/transfers',json=params,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_exchange_rate':
                r=requests.get(f'{self.BASE_URL}/v1/rates?source={params.get("source")}&target={params.get("target")}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_transfers':
                r=requests.get(f'{self.BASE_URL}/v1/transfers?profileId={self.profile_id}',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
