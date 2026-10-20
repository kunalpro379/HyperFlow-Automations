"""ServiceNow Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.instance=c.get('instance','')
        self.user=c.get('user','')
        self.password=c.get('password','')
        self.auth=(self.user,self.password)
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'https://{self.instance}.service-now.com/api/now/table/sys_user',auth=self.auth,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            table=params.get('table','incident')
            url=f'https://{self.instance}.service-now.com/api/now/table/{table}'
            if action=='create':
                r=requests.post(url,json=params.get('data',{}),auth=self.auth,timeout=self.timeout)
                return r.json()
            elif action=='list':
                r=requests.get(url,auth=self.auth,timeout=self.timeout)
                return r.json()
            elif action=='get':
                record_id=params.get('record_id','')
                r=requests.get(f'{url}/{record_id}',auth=self.auth,timeout=self.timeout)
                return r.json()
            elif action=='update':
                record_id=params.get('record_id','')
                r=requests.put(f'{url}/{record_id}',json=params.get('data',{}),auth=self.auth,timeout=self.timeout)
                return r.json()
            elif action=='delete':
                record_id=params.get('record_id','')
                requests.delete(f'{url}/{record_id}',auth=self.auth,timeout=self.timeout)
                return {'deleted':True}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
