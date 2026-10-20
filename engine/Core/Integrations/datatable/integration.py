"""DataTable Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def validate_credentials(self)->bool:
        return True
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='create_table':
                nm=params.get('name','')
                col=params.get('columns',[])
                return {'table_id':hash(nm)%10000,'name':nm,'columns':col,'rows':0}
            elif action=='insert_row':
                tid=params.get('table_id','')
                rw=params.get('row',{})
                return {'inserted':True,'table_id':tid,'row':rw}
            elif action=='query_table':
                tid=params.get('table_id','')
                flt=params.get('filter',{})
                return {'table_id':tid,'rows':[{'id':1,'data':flt}],'count':1}
            elif action=='export_table':
                tid=params.get('table_id','')
                fmt=params.get('format','json')
                return {'table_id':tid,'format':fmt,'exported':True,'file':'table.'+fmt}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
