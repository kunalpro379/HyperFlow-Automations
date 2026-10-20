"""If Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def validate_credentials(self)->bool:
        return True
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='evaluate_condition':
                expr=params.get('expression','')
                d=params.get('data',{})
                try:
                    r=eval(expr,{"__builtins__":{}},d)
                    return {'result':r,'branch':'true' if r else 'false'}
                except Exception as e:return {'error':str(e)}
            elif action=='compare_values':
                v1=params.get('value1')
                v2=params.get('value2')
                op=params.get('operator','==')
                ops={'==':lambda a,b:a==b,'>':lambda a,b:a>b,'<':lambda a,b:a<b,'>=':lambda a,b:a>=b,'<=':lambda a,b:a<=b,'!=':lambda a,b:a!=b}
                r=ops.get(op,lambda a,b:a==b)(v1,v2)
                return {'result':r,'branch':'true' if r else 'false'}
            elif action=='route_items':
                it=params.get('items',[])
                cd=params.get('condition',{})
                t,f=[],[]
                for i in it:
                    try:
                        if eval(cd.get('expr',''),{"__builtins__":{}},i):t.append(i)
                        else:f.append(i)
                    except:f.append(i)
                return {'true':t,'false':f}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
