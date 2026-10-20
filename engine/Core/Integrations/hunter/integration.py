"""Hunter Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.hunter.io/v2'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/domain-search?domain=google.com&api_key={self.api_key}&limit=1',timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='domain_search':
                d=params.get('domain','')
                r=requests.get(f'{self.BASE_URL}/domain-search?domain={d}&api_key={self.api_key}',timeout=self.timeout)
                return r.json()
            elif action=='email_finder':
                d=params.get('domain','')
                fn=params.get('first_name','')
                ln=params.get('last_name','')
                r=requests.get(f'{self.BASE_URL}/email-finder?domain={d}&first_name={fn}&last_name={ln}&api_key={self.api_key}',timeout=self.timeout)
                return r.json()
            elif action=='email_verifier':
                em=params.get('email','')
                r=requests.get(f'{self.BASE_URL}/email-verifier?email={em}&api_key={self.api_key}',timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
