"""Onfleet Integration"""
import requests,sys,os,base64
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.onfleet.com/2.0'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
        auth_str=base64.b64encode(f'{self.api_key}:'.encode()).decode()
        self.headers={'Authorization':f'Basic {auth_str}'}
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/administrators',headers=self.headers,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='create_recipient':
                r=requests.post(f'{self.BASE_URL}/recipients',json=params.get('data',{}),headers=self.headers,timeout=self.timeout)
                return r.json()
            elif action=='create_task':
                r=requests.post(f'{self.BASE_URL}/tasks',json=params.get('data',{}),headers=self.headers,timeout=self.timeout)
                return r.json()
            elif action=='list_teams':
                r=requests.get(f'{self.BASE_URL}/teams',headers=self.headers,timeout=self.timeout)
                return r.json()
            elif action=='get_hub':
                r=requests.get(f'{self.BASE_URL}/hubs',headers=self.headers,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
