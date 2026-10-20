"""Wait Integration"""
import time,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='delay':
                seconds=params.get('seconds',0)
                milliseconds=params.get('milliseconds',0)
                total=(seconds*1000+milliseconds)/1000
                time.sleep(total)
                return {'waited':total}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
    def validate_credentials(self)->bool:return True
