"""Merge Integration"""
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
            if action=='merge_objects':
                o1=params.get('object1',{})
                o2=params.get('object2',{})
                m={**o1,**o2}
                return {'merged':m}
            elif action=='merge_arrays':
                a1=params.get('array1',[])
                a2=params.get('array2',[])
                m=a1+a2
                return {'merged':m}
            elif action=='merge_objects_deep':
                o1=params.get('object1',{})
                o2=params.get('object2',{})
                def d_m(x,y):
                    for k,v in y.items():
                        if k in x and isinstance(x[k],dict)and isinstance(v,dict):d_m(x[k],v)
                        else:x[k]=v
                    return x
                m=d_m(o1.copy(),o2)
                return {'merged':m}
            elif action=='merge_by_key':
                a1=params.get('array1',[])
                a2=params.get('array2',[])
                k=params.get('key','id')
                m={}
                for x in a1:m[x.get(k)]=x
                for x in a2:
                    kid=x.get(k)
                    if kid in m:m[kid]={**m[kid],**x}
                    else:m[kid]=x
                return {'merged':list(m.values())}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
