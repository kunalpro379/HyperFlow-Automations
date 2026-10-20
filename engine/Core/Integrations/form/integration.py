"""Form Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def validate_credentials(self)->bool:
        return True
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='create_form':
                nm=params.get('name','')
                fds=params.get('fields',[])
                return {'form_id':'form_'+str(hash(nm))%10000,'name':nm,'fields':fds,'status':'created'}
            elif action=='validate_form':
                d=params.get('data',{})
                fds=params.get('fields',[])
                err=[]
                for f in fds:
                    fn=f.get('name','')
                    req=f.get('required',False)
                    if req and fn not in d:err.append(f'Field {fn} required')
                return {'valid':len(err)==0,'errors':err}
            elif action=='submit_form':
                d=params.get('data',{})
                fds=params.get('fields',[])
                err=[]
                for f in fds:
                    fn=f.get('name','')
                    req=f.get('required',False)
                    if req and fn not in d:err.append(f'Field {fn} required')
                if len(err)>0:return {'status':'error','errors':err}
                return {'status':'submitted','data':d,'submission_id':'sub_'+str(hash(str(d)))%10000}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
