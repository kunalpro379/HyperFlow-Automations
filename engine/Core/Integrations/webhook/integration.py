"""Webhook"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
    def validate_credentials(self)->bool:
        return True
    def execute(self,action:str,params:dict)->dict:
        if action.lower()=='trigger':
            return {'triggered':True,'data':params.get('data',{})}
        elif action.lower()=='validate':
            return {'valid':True,'url':params.get('url')}
        else:return {'error':f'Unknown:{action}'}
