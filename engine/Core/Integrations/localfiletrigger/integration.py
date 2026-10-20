"""LocalFileTrigger Integration"""
import sys,os,watchdog.observers,watchdog.events
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.path=c.get('path','.')
        self.watch_dir=c.get('watch_dir',True)
    def validate_credentials(self)->bool:
        return os.path.exists(self.path)
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='watch':
                ev=[]
                class H(watchdog.events.FileSystemEventHandler):
                    def on_modified(s,e):ev.append({'event':'modified','path':e.src_path})
                    def on_created(s,e):ev.append({'event':'created','path':e.src_path})
                    def on_deleted(s,e):ev.append({'event':'deleted','path':e.src_path})
                obs=watchdog.observers.Observer()
                obs.schedule(H(),self.path,recursive=self.watch_dir)
                obs.start()
                obs.stop()
                return {'events':ev}
            elif action=='get_path':
                return {'path':self.path,'exists':os.path.exists(self.path)}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
