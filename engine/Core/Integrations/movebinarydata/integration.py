"""MoveBinaryData Integration"""
import base64,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
    def validate_credentials(self)->bool:
        return True
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='binary_to_json':
                d=params.get('data',b'')
                e=params.get('encoding','utf-8')
                if isinstance(d,bytes):
                    r=d.decode(e)
                else:r=str(d)
                return {'json':r}
            elif action=='json_to_binary':
                d=params.get('data','')
                e=params.get('encoding','utf-8')
                b=d.encode(e)
                return {'binary':base64.b64encode(b).decode()}
            elif action=='base64_encode':
                d=params.get('data','')
                e=params.get('encoding','utf-8')
                if isinstance(d,str):d=d.encode(e)
                return {'encoded':base64.b64encode(d).decode()}
            elif action=='base64_decode':
                d=params.get('data','')
                e=params.get('encoding','utf-8')
                return {'decoded':base64.b64decode(d).decode(e)}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
