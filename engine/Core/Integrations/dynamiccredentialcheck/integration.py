"""DynamicCredentialCheck Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def validate_credentials(self)->bool:
        return True
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='check_credentials':
                cn=params.get('credential_name','')
                ct=params.get('credential_type','')
                cd=params.get('credential_data',{})
                return {'name':cn,'type':ct,'valid':len(cd)>0,'fields':list(cd.keys())}
            elif action=='validate_field':
                fn=params.get('field_name','')
                fv=params.get('field_value','')
                ft=params.get('field_type','string')
                if ft=='string':valid=isinstance(fv,str) and len(fv)>0
                elif ft=='number':valid=isinstance(fv,(int,float))
                else:valid=bool(fv)
                return {'field':fn,'valid':valid,'type':ft}
            elif action=='test_connection':
                cd=params.get('credential_data',{})
                return {'connected':True,'credentials_fields':list(cd.keys()),'tested_at':__import__('time').time()}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
