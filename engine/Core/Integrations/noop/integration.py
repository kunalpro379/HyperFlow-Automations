"""NoOp Integration"""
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
            if action=='pass_through':
                return {'data':params.get('data',None),'status':'ok'}
            elif action=='noop':
                return {'status':'ok','message':'No operation performed'}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
