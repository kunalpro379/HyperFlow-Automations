"""FunctionItem Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def validate_credentials(self)->bool:
        return True
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='execute_code':
                c=params.get('code','')
                d=params.get('data',{})
                try:
                    r=eval(c,{"__builtins__":{}},d)
                    return {'result':r,'status':'success'}
                except Exception as e:return {'error':str(e),'status':'error'}
            elif action=='map_items':
                it=params.get('items',[])
                fn=params.get('function','')
                res=[]
                for i in it:
                    try:
                        r=eval(fn,{"__builtins__":{}},{'item':i})
                        res.append(r)
                    except:res.append(None)
                return {'results':res}
            elif action=='filter_items':
                it=params.get('items',[])
                cd=params.get('condition','')
                res=[i for i in it if eval(cd,{"__builtins__":{}},{'item':i})]
                return {'results':res}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
