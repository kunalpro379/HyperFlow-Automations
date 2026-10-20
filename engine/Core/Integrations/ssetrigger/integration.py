"""SseTrigger Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.url=c.get('url','')
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='connect':
                import requests
                r=requests.get(self.url,stream=True,timeout=self.timeout)
                events=[]
                for line in r.iter_lines():
                    if line:
                        events.append(line.decode('utf-8'))
                        if len(events)>=params.get('max_events',10):break
                return {'events':events}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
    def validate_credentials(self)->bool:
        try:
            import requests
            r=requests.get(self.url,timeout=5)
            return r.status_code==200
        except:return False
