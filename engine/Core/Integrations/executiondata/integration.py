"""ExecutionData Integration"""
import sys,os,json
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def validate_credentials(self)->bool:
        return True
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='get_execution_data':
                ed=params.get('execution_data',{})
                nd=params.get('node_index',0)
                it=params.get('item_index',0)
                if nd>=0 and nd<len(ed):
                    return {'data':ed[nd].get(it,{})}
                return {'error':'Invalid node index'}
            elif action=='set_execution_data':
                ed=params.get('execution_data',[])
                nd=params.get('node_index',0)
                it=params.get('item_index',0)
                d=params.get('data',{})
                if nd>=0 and nd<len(ed):
                    ed[nd][it]=d
                    return {'status':'updated','data':ed}
                return {'error':'Invalid node index'}
            elif action=='extract_from_path':
                d=params.get('data',{})
                p=params.get('path','')
                ps=p.split('.')
                for pt in ps:
                    if isinstance(d,dict):d=d.get(pt)
                    else:return {'error':'Invalid path'}
                return {'value':d}
            elif action=='aggregate_data':
                ed=params.get('execution_data',[])
                ag={'count':len(ed),'data':ed}
                return ag
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
