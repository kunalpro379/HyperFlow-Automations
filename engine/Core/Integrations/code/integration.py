"""Code Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def validate_credentials(self)->bool:
        return True
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='execute_code':
                cd=params.get('code','')
                lang=params.get('language','python')
                try:
                    r=eval(cd,{"__builtins__":{}})
                    return {'result':r,'language':lang,'status':'success'}
                except Exception as e:return {'error':str(e),'status':'error'}
            elif action=='validate_syntax':
                cd=params.get('code','')
                try:
                    compile(cd,'<string>','exec')
                    return {'valid':True,'status':'syntax_ok'}
                except SyntaxError as e:return {'valid':False,'error':str(e)}
            elif action=='format_code':
                cd=params.get('code','')
                return {'formatted':cd.strip(),'lines':len(cd.split('\n'))}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
