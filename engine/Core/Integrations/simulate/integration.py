"""Simulate Integration"""
import random,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='random_number':
                return {'value':random.randint(params.get('min',0),params.get('max',100))}
            elif action=='random_choice':
                return {'value':random.choice(params.get('choices',[]))}
            elif action=='generate_data':
                return {'data':[{'id':i,'value':random.randint(0,100)} for i in range(params.get('count',10))]}
            elif action=='error':
                return {'error':params.get('message','Simulated error')}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
    def validate_credentials(self)->bool:return True
