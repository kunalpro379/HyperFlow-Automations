"""Copper Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.copper.com/developer_api/v1'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            h={'X-PB-API-KEY':self.api_key}
            r=requests.get(f'{self.BASE_URL}/account',headers=h,timeout=self.timeout)
            return r.status_code in[200,401]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'X-PB-API-KEY':self.api_key,'Content-Type':'application/json'}
            if action=='create_person':
                d={'name':params.get('name',''),'emails':[{'email':params.get('email','')}]}
                r=requests.post(f'{self.BASE_URL}/people',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_people':
                r=requests.get(f'{self.BASE_URL}/people',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_opportunity':
                d={'name':params.get('name',''),'value':params.get('value',0)}
                r=requests.post(f'{self.BASE_URL}/opportunities',json=d,headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
