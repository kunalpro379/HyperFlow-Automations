"""Filter Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def validate_credentials(self)->bool:
        return True
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='filter_by_condition':
                it=params.get('items',[])
                cd=params.get('condition','')
                res=[i for i in it if eval(cd,{"__builtins__":{}},{'item':i})]
                return {'items':res,'count':len(res)}
            elif action=='filter_by_type':
                it=params.get('items',[])
                t=params.get('type','')
                res=[i for i in it if isinstance(i,eval(t,{"__builtins__":{}}))]
                return {'items':res,'count':len(res)}
            elif action=='filter_duplicates':
                it=params.get('items',[])
                k=params.get('key','')
                seen=set()
                res=[]
                for i in it:
                    v=i.get(k) if isinstance(i,dict) else i
                    if v not in seen:
                        seen.add(v)
                        res.append(i)
                return {'items':res,'removed':len(it)-len(res)}
            elif action=='filter_by_range':
                it=params.get('items',[])
                mn=params.get('min',None)
                mx=params.get('max',None)
                res=[i for i in it if (mn is None or i>=mn) and (mx is None or i<=mx)]
                return {'items':res,'count':len(res)}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
