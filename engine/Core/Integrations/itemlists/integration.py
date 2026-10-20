"""ItemLists Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
    def validate_credentials(self)->bool:
        return True
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='create_list':
                it=params.get('items',[])
                nm=params.get('name','list')
                return {'name':nm,'items':it,'count':len(it)}
            elif action=='filter_items':
                it=params.get('items',[])
                fn=params.get('filter_name','')
                fv=params.get('filter_value','')
                r=[x for x in it if x.get(fn)==fv]
                return {'filtered':r,'count':len(r)}
            elif action=='sort_items':
                it=params.get('items',[])
                sk=params.get('sort_key','')
                r=sorted(it,key=lambda x:x.get(sk,''))
                return {'sorted':r}
            elif action=='deduplicate':
                it=params.get('items',[])
                uk=params.get('unique_key','')
                seen=set()
                r=[]
                for x in it:
                    uid=x.get(uk)
                    if uid not in seen:
                        seen.add(uid)
                        r.append(x)
                return {'deduplicated':r,'removed':len(it)-len(r)}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
