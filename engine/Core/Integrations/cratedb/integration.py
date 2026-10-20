"""CrateDb Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.base_url=c.get('base_url','http://localhost:4200')
        self.user=c.get('username','')
        self.pwd=c.get('password','')
    def validate_credentials(self)->bool:
        try:
            r=requests.post(f'{self.base_url}/_sql',json={'stmt':'SELECT 1'},auth=(self.user,self.pwd),timeout=self.timeout)
            return r.status_code in[200,401]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='execute_query':
                q=params.get('query','')
                d={'stmt':q}
                r=requests.post(f'{self.base_url}/_sql',json=d,auth=(self.user,self.pwd),timeout=self.timeout)
                return r.json()
            elif action=='create_table':
                tn=params.get('table_name','')
                col=params.get('columns','')
                q=f'CREATE TABLE {tn} ({col})'
                d={'stmt':q}
                r=requests.post(f'{self.base_url}/_sql',json=d,auth=(self.user,self.pwd),timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
