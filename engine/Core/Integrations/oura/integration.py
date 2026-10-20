"""Oura Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.ouraring.com/v2'
    def __init__(self,c):
        super().__init__(c)
        self.access_token=c.get('access_token','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/usercollection/personal_info',headers={'Authorization':f'Bearer {self.access_token}'},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.access_token}'}
            if action=='get_sleep':
                start_date=params.get('start_date','')
                end_date=params.get('end_date','')
                r=requests.get(f'{self.BASE_URL}/usercollection/sleep?start_date={start_date}&end_date={end_date}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_activity':
                start_date=params.get('start_date','')
                end_date=params.get('end_date','')
                r=requests.get(f'{self.BASE_URL}/usercollection/activity?start_date={start_date}&end_date={end_date}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_readiness':
                start_date=params.get('start_date','')
                end_date=params.get('end_date','')
                r=requests.get(f'{self.BASE_URL}/usercollection/readiness?start_date={start_date}&end_date={end_date}',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
