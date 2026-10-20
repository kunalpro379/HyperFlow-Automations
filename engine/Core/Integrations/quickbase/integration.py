"""QuickBase Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.quickbase.com/v1'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
        self.realm=c.get('realm','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/tables',headers={'QB-Realm-Hostname':self.realm,'Authorization':f'QB-USER-TOKEN {self.api_key}'},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'QB-Realm-Hostname':self.realm,'Authorization':f'QB-USER-TOKEN {self.api_key}','Content-Type':'application/json'}
            if action=='list_tables':
                r=requests.get(f'{self.BASE_URL}/tables',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_records':
                table_id=params.get('table_id','')
                r=requests.post(f'{self.BASE_URL}/records/query',json={'from':table_id},headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_record':
                table_id=params.get('table_id','')
                r=requests.post(f'{self.BASE_URL}/records',json={'to':table_id,'data':params.get('data',[])},headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
