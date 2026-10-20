"""Switch Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='evaluate':
                cond=params.get('condition','')
                value=params.get('value')
                cases=params.get('cases',[])
                default=params.get('default')
                for case in cases:
                    if self._eval_condition(value,case.get('op'),case.get('expected')):
                        return {'match':case.get('result')}
                return {'match':default}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
    def validate_credentials(self)->bool:return True
    def _eval_condition(self,value,op,expected):
        if op=='equal':return value==expected
        elif op=='not_equal':return value!=expected
        elif op=='gt':return value>expected
        elif op=='lt':return value<expected
        elif op=='gte':return value>=expected
        elif op=='lte':return value<=expected
        elif op=='contains':return expected in str(value)
        return False
