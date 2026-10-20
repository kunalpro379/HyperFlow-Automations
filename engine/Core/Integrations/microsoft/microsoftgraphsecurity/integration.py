"""Microsoft Graph Security Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://graph.microsoft.com/v1.0/security'
    def __init__(self,c):
        super().__init__(c)
        self.access_token=c.get('access_token','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.access_token}'}
            r=requests.get(f'{self.BASE_URL}/alerts?$top=1',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.access_token}','Content-Type':'application/json'}
            if action=='list_alerts':
                r=requests.get(f'{self.BASE_URL}/alerts',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_alert':
                aid=params.get('alert_id','')
                r=requests.get(f'{self.BASE_URL}/alerts/{aid}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='update_alert':
                aid=params.get('alert_id','')
                d=params.get('data',{})
                r=requests.patch(f'{self.BASE_URL}/alerts/{aid}',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_incidents':
                r=requests.get(f'{self.BASE_URL}/incidents',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_incident':
                iid=params.get('incident_id','')
                r=requests.get(f'{self.BASE_URL}/incidents/{iid}',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
