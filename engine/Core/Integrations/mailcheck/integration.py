"""Mailcheck Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.mailcheck.co'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/v1/info?api_key={self.api_key}',timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='check_email':
                em=params.get('email','')
                r=requests.get(f'{self.BASE_URL}/v1/verify?email={em}&api_key={self.api_key}',timeout=self.timeout)
                return r.json()
            elif action=='get_credits':
                r=requests.get(f'{self.BASE_URL}/v1/info?api_key={self.api_key}',timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
