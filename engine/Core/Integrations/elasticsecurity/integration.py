"""ElasticSecurity Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.base_url=c.get('base_url','http://localhost:5601')
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.api_key}'}
            r=requests.get(f'{self.base_url}/api/detection_engine/rules',headers=h,timeout=self.timeout)
            return r.status_code in[200,401]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_key}','Content-Type':'application/json'}
            if action=='list_rules':
                r=requests.get(f'{self.base_url}/api/detection_engine/rules',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_rule':
                d={'name':params.get('name',''),'description':params.get('description',''),'risk_score':params.get('risk_score',0)}
                r=requests.post(f'{self.base_url}/api/detection_engine/rules',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_alerts':
                r=requests.get(f'{self.base_url}/api/detection_engine/signals/_find',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
