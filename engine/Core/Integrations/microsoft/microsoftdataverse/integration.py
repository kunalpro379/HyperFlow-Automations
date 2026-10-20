"""Microsoft Dataverse Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.org_url=c.get('org_url','')
        self.access_token=c.get('access_token','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.access_token}'}
            r=requests.get(f'{self.org_url}/api/data/v9.0',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.access_token}','Content-Type':'application/json'}
            if action=='get_records':
                t=params.get('table','')
                r=requests.get(f'{self.org_url}/api/data/v9.0/{t}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_record':
                t=params.get('table','')
                rid=params.get('record_id','')
                r=requests.get(f'{self.org_url}/api/data/v9.0/{t}({rid})',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_record':
                t=params.get('table','')
                d=params.get('data',{})
                r=requests.post(f'{self.org_url}/api/data/v9.0/{t}',json=d,headers=h,timeout=self.timeout)
                return {'id':r.headers.get('OData-EntityId','').split('(')[-1].rstrip(')')}
            elif action=='update_record':
                t=params.get('table','')
                rid=params.get('record_id','')
                d=params.get('data',{})
                r=requests.patch(f'{self.org_url}/api/data/v9.0/{t}({rid})',json=d,headers=h,timeout=self.timeout)
                return {'updated':r.status_code==204}
            elif action=='delete_record':
                t=params.get('table','')
                rid=params.get('record_id','')
                r=requests.delete(f'{self.org_url}/api/data/v9.0/{t}({rid})',headers=h,timeout=self.timeout)
                return {'deleted':r.status_code==204}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
