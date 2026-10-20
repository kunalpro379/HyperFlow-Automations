"""E2eTest Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def validate_credentials(self)->bool:
        return True
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='start_test':
                tn=params.get('test_name','')
                return {'status':'running','test_name':tn,'test_id':hash(tn)%1000}
            elif action=='run_assertion':
                exp=params.get('expected')
                act=params.get('actual')
                op=params.get('operator','==')
                ops={'==':lambda a,b:a==b,'>':lambda a,b:a>b,'<':lambda a,b:a<b,'in':lambda a,b:a in b}
                r=ops.get(op,lambda a,b:a==b)(act,exp)
                return {'passed':r,'expected':exp,'actual':act}
            elif action=='end_test':
                tn=params.get('test_name','')
                st=params.get('status','passed')
                return {'status':'completed','test_name':tn,'result':st}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
