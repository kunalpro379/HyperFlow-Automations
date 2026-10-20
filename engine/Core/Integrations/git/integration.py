"""Git Integration"""
import subprocess,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def validate_credentials(self)->bool:
        try:
            subprocess.run(['git','--version'],capture_output=True,check=True)
            return True
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='clone':
                url=params.get('url','')
                path=params.get('path','')
                r=subprocess.run(['git','clone',url,path],capture_output=True,text=True,timeout=self.timeout)
                return {'status':'success' if r.returncode==0 else 'error','output':r.stdout,'error':r.stderr}
            elif action=='commit':
                path=params.get('path','')
                msg=params.get('message','')
                r=subprocess.run(['git','-C',path,'commit','-m',msg],capture_output=True,text=True,timeout=self.timeout)
                return {'status':'success' if r.returncode==0 else 'error','output':r.stdout}
            elif action=='push':
                path=params.get('path','')
                r=subprocess.run(['git','-C',path,'push'],capture_output=True,text=True,timeout=self.timeout)
                return {'status':'success' if r.returncode==0 else 'error','output':r.stdout}
            elif action=='pull':
                path=params.get('path','')
                r=subprocess.run(['git','-C',path,'pull'],capture_output=True,text=True,timeout=self.timeout)
                return {'status':'success' if r.returncode==0 else 'error','output':r.stdout}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
