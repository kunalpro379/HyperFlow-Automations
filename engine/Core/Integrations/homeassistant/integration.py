"""Home Assistant Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.base_url=c.get('base_url','http://localhost:8123')
        self.token=c.get('token','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.token}'}
            r=requests.get(f'{self.base_url}/api/',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.token}','Content-Type':'application/json'}
            if action=='get_state':
                eid=params.get('entity_id','')
                r=requests.get(f'{self.base_url}/api/states/{eid}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='set_state':
                eid=params.get('entity_id','')
                st=params.get('state','')
                d={'state':st}
                r=requests.post(f'{self.base_url}/api/states/{eid}',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='call_service':
                dom=params.get('domain','')
                svc=params.get('service','')
                d=params.get('data',{})
                r=requests.post(f'{self.base_url}/api/services/{dom}/{svc}',json={'entity_id':params.get('entity_id'),**d},headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
