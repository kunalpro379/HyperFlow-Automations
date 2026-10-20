"""Dropcontact Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.dropcontact.io/batch'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            h={'X-API-Key':self.api_key}
            r=requests.get(f'{self.BASE_URL}',headers=h,timeout=self.timeout)
            return r.status_code in[200,401]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'X-API-Key':self.api_key,'Content-Type':'application/json'}
            if action=='enrich_email':
                em=params.get('email','')
                fn=params.get('first_name','')
                ln=params.get('last_name','')
                d={'emails':[{'email':em,'first_name':fn,'last_name':ln}]}
                r=requests.post(f'{self.BASE_URL}',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='verify_email':
                em=params.get('email','')
                d={'emails':[{'email':em}]}
                r=requests.post(f'{self.BASE_URL}',json=d,headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
