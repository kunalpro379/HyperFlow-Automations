"""Set Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.variables=c.get('variables',{})
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='set':
                key=params.get('key','')
                self.variables[key]=params.get('value')
                return {'success':True,'variables':self.variables}
            elif action=='get':
                return {'value':self.variables.get(params.get('key'))}
            elif action=='list':
                return {'variables':self.variables}
            elif action=='delete':
                if params.get('key') in self.variables:del self.variables[params.get('key')]
                return {'success':True}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
    def validate_credentials(self)->bool:return True
