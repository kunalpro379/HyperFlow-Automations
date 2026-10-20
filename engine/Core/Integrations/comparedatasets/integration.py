"""CompareDatasets Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def validate_credentials(self)->bool:
        return True
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='compare_arrays':
                a1=params.get('array1',[])
                a2=params.get('array2',[])
                sm=[x for x in a1 if x in a2]
                df=[x for x in a1 if x not in a2]
                return {'same':sm,'different':df,'count_same':len(sm),'count_diff':len(df)}
            elif action=='compare_objects':
                o1=params.get('object1',{})
                o2=params.get('object2',{})
                k1=set(o1.keys())
                k2=set(o2.keys())
                ck=k1&k2
                nk=k1^k2
                dd={}
                for k in ck:
                    if o1[k]!=o2[k]:dd[k]={'obj1':o1[k],'obj2':o2[k]}
                return {'common_keys':list(ck),'new_keys':list(nk),'differences':dd}
            elif action=='merge_datasets':
                d1=params.get('dataset1',[])
                d2=params.get('dataset2',[])
                return {'merged':d1+d2,'count':len(d1)+len(d2)}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
