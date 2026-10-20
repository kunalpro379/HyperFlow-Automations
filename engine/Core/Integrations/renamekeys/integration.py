"""RenameKeys Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='rename':
                data=params.get('data',{})
                mapping=params.get('mapping',{})
                result={}
                for k,v in data.items():
                    new_k=mapping.get(k,k)
                    result[new_k]=v
                return result
            elif action=='rename_nested':
                data=params.get('data',{})
                mapping=params.get('mapping',{})
                def rename_recursive(obj,m):
                    if isinstance(obj,dict):
                        return {m.get(k,k):rename_recursive(v,m) for k,v in obj.items()}
                    elif isinstance(obj,list):
                        return [rename_recursive(item,m) for item in obj]
                    return obj
                return rename_recursive(data,mapping)
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
    def validate_credentials(self)->bool:return True
