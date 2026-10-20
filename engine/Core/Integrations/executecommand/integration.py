"""ExecuteCommand Integration"""
import subprocess,sys,os,shlex
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def validate_credentials(self)->bool:
        return True
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='execute_command':
                cmd=params.get('command','')
                wd=params.get('working_directory','')
                try:
                    r=subprocess.run(cmd,shell=True,capture_output=True,text=True,timeout=self.timeout,cwd=wd if wd else None)
                    return {'status':'success' if r.returncode==0 else 'error','stdout':r.stdout,'stderr':r.stderr,'code':r.returncode}
                except subprocess.TimeoutExpired:return {'error':'Command timeout'}
            elif action=='execute_shell_script':
                sc=params.get('script','')
                try:
                    r=subprocess.run(sc,shell=True,capture_output=True,text=True,timeout=self.timeout)
                    return {'status':'success' if r.returncode==0 else 'error','output':r.stdout,'error':r.stderr}
                except:return {'error':'Script execution failed'}
            elif action=='run_python':
                py=params.get('python_code','')
                try:
                    loc={}
                    exec(py,{"__builtins__":{}},loc)
                    return {'status':'success','result':loc}
                except Exception as e:return {'error':str(e)}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
