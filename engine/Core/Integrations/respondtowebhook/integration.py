"""RespondToWebhook Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='respond':
                response_code=params.get('status_code',200)
                response_body=params.get('body',{})
                headers=params.get('headers',{})
                return {'status':response_code,'body':response_body,'headers':headers}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
    def validate_credentials(self)->bool:return True
