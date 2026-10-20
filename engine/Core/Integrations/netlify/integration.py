"""Netlify Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.netlify.com/api/v1'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.api_key}'}
            r=requests.get(f'{self.BASE_URL}/user',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_key}','Content-Type':'application/json'}
            if action=='list_sites':
                r=requests.get(f'{self.BASE_URL}/sites',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_site':
                sid=params.get('site_id','')
                r=requests.get(f'{self.BASE_URL}/sites/{sid}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_deploy':
                sid=params.get('site_id','')
                d=params.get('data',{})
                r=requests.post(f'{self.BASE_URL}/sites/{sid}/deploys',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_deploys':
                sid=params.get('site_id','')
                r=requests.get(f'{self.BASE_URL}/sites/{sid}/deploys',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='cancel_deploy':
                did=params.get('deploy_id','')
                r=requests.post(f'{self.BASE_URL}/deploys/{did}/cancel',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
