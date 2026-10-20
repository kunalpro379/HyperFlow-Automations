"""ErrorTrigger Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def validate_credentials(self)->bool:
        return True
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='trigger_on_error':
                err=params.get('error','')
                msg=params.get('message','')
                typ=params.get('type','error')
                return {'triggered':True,'error':err,'message':msg,'type':typ,'timestamp':__import__('time').time()}
            elif action=='handle_error':
                err=params.get('error','')
                st=params.get('strategy','retry')
                if st=='retry':return {'action':'retry','max_attempts':3}
                elif st=='skip':return {'action':'skip','continue':True}
                elif st=='alert':return {'action':'alert','notify':True}
                else:return {'action':'handle','error':err}
            elif action=='log_error':
                err=params.get('error','')
                ctx=params.get('context',{})
                return {'logged':True,'error':err,'context':ctx,'timestamp':__import__('time').time()}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
