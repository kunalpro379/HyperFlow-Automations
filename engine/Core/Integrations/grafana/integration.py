"""Grafana Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.base_url=c.get('base_url','')
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.api_key}'}
            r=requests.get(f'{self.base_url}/api/health',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_key}','Content-Type':'application/json'}
            if action=='get_dashboard':
                did=params.get('dashboard_id','')
                r=requests.get(f'{self.base_url}/api/dashboards/uid/{did}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_alert':
                d={'title':params.get('title',''),'message':params.get('message','')}
                r=requests.post(f'{self.base_url}/api/alerts',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_dashboards':
                r=requests.get(f'{self.base_url}/api/search?type=dash-db',headers=h,timeout=self.timeout)
                return {'dashboards':r.json()}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
