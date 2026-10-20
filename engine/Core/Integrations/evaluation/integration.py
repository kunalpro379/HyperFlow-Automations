"""Evaluation Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def validate_credentials(self)->bool:
        return True
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='evaluate_expression':
                exp=params.get('expression','')
                d=params.get('data',{})
                try:
                    r=eval(exp,{"__builtins__":{}},d)
                    return {'result':r,'type':str(type(r).__name__)}
                except Exception as e:return {'error':str(e)}
            elif action=='evaluate_condition':
                cd=params.get('condition','')
                d=params.get('data',{})
                try:
                    r=eval(cd,{"__builtins__":{}},d)
                    return {'result':r,'branch':'true' if r else 'false'}
                except Exception as e:return {'error':str(e)}
            elif action=='compare_values':
                v1=params.get('value1')
                v2=params.get('value2')
                op=params.get('operator','==')
                ops={'==':lambda a,b:a==b,'>':lambda a,b:a>b,'<':lambda a,b:a<b,'>=':lambda a,b:a>=b,'<=':lambda a,b:a<=b,'!=':lambda a,b:a!=b}
                r=ops.get(op,lambda a,b:a==b)(v1,v2)
                return {'result':r}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
