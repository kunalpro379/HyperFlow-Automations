"""WorkflowTrigger Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.n8n_url=c.get('n8n_url','http://localhost:5678')
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='trigger':
                r=requests.post(f'{self.n8n_url}/webhook-test/{params.get("workflow_id")}',json=params.get('data',{}),timeout=self.timeout)
                return r.json()
            elif action=='list':
                r=requests.get(f'{self.n8n_url}/rest/workflows',timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.n8n_url}/rest/workflows',timeout=5)
            return r.status_code in [200,401]
        except:return False
