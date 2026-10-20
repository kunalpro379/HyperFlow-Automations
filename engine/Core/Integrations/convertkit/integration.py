"""ConvertKit Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.convertkit.com/v3'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/creator/profile?api_key={self.api_key}',timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='add_subscriber':
                em=params.get('email','')
                fn=params.get('first_name','')
                fid=params.get('form_id','')
                d={'email':em,'first_name':fn}
                r=requests.post(f'{self.BASE_URL}/forms/{fid}/subscribe?api_key={self.api_key}',json=d,timeout=self.timeout)
                return r.json()
            elif action=='list_forms':
                r=requests.get(f'{self.BASE_URL}/forms?api_key={self.api_key}',timeout=self.timeout)
                return r.json()
            elif action=='get_subscribers':
                r=requests.get(f'{self.BASE_URL}/subscribers?api_key={self.api_key}',timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
