"""Transform Integration"""
import json,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='map':
                data=params.get('data',[])
                return [self._apply_mapping(d,params.get('mapping',{})) for d in data]
            elif action=='filter':
                data=params.get('data',[])
                key=params.get('key','')
                val=params.get('value')
                return [d for d in data if d.get(key)==val]
            elif action=='group':
                data=params.get('data',[])
                key=params.get('key','')
                result={}
                for d in data:
                    k=d.get(key)
                    if k not in result:result[k]=[]
                    result[k].append(d)
                return result
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
    def validate_credentials(self)->bool:return True
    def _apply_mapping(self,obj,mapping):
        result={}
        for k,v in mapping.items():
            result[k]=self._get_nested(obj,v)
        return result
    def _get_nested(self,obj,path):
        for p in path.split('.'):
            if isinstance(obj,dict):obj=obj.get(p)
            else:return None
        return obj
