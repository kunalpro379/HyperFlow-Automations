"""ManualTrigger Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
    def validate_credentials(self)->bool:
        return True
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='trigger':
                return {'triggered':True,'timestamp':__import__('time').time()}
            elif action=='get_status':
                return {'status':'ready','action':'manual_trigger'}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
