"""WriteBinaryFile Integration"""
import sys,os,base64
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='write':
                fp=params.get('file_path','')
                data=params.get('data','')
                if params.get('is_base64'):data=base64.b64decode(data)
                else:data=data.encode()
                with open(fp,'wb') as f:f.write(data)
                return {'success':True,'file':fp}
            elif action=='append':
                fp=params.get('file_path','')
                data=params.get('data','')
                if params.get('is_base64'):data=base64.b64decode(data)
                else:data=data.encode()
                with open(fp,'ab') as f:f.write(data)
                return {'success':True,'file':fp}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
    def validate_credentials(self)->bool:return True
