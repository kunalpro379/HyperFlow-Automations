"""Flow Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def validate_credentials(self)->bool:
        return True
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='branch_flow':
                c=params.get('condition','')
                t=params.get('true_branch',{})
                f=params.get('false_branch',{})
                try:
                    r=eval(c,{"__builtins__":{}},params.get('data',{}))
                    return {'branch':'true' if r else 'false','result':t if r else f}
                except:return {'error':'Invalid condition'}
            elif action=='loop_flow':
                it=params.get('items',[])
                fn=params.get('function','')
                res=[]
                for i in it:
                    try:
                        r=eval(fn,{"__builtins__":{}},{'item':i})
                        res.append(r)
                    except:res.append(None)
                return {'results':res,'count':len(res)}
            elif action=='parallel_flow':
                ts=params.get('tasks',[])
                res=[]
                for t in ts:
                    try:res.append({'task':t.get('name',''),'result':t.get('result',None)})
                    except:pass
                return {'results':res,'count':len(res)}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
