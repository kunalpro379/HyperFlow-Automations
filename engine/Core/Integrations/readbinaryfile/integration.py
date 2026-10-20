"""ReadBinaryFile Integration"""
import sys,os,base64
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='read':
                fp=params.get('file_path','')
                with open(fp,'rb') as f:
                    data=f.read()
                return {'content':base64.b64encode(data).decode(),'size':len(data)}
            elif action=='read_text':
                fp=params.get('file_path','')
                with open(fp,'rb') as f:
                    data=f.read()
                return {'content':data.decode('utf-8')}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
    def validate_credentials(self)->bool:return True
