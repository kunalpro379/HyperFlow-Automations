"""Microsoft To Do Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://graph.microsoft.com/v1.0/me/todo/lists'
    def __init__(self,c):
        super().__init__(c)
        self.access_token=c.get('access_token','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.access_token}'}
            r=requests.get(self.BASE_URL,headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.access_token}','Content-Type':'application/json'}
            if action=='list_lists':
                r=requests.get(self.BASE_URL,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_list':
                lid=params.get('list_id','')
                r=requests.get(f'{self.BASE_URL}/{lid}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_tasks':
                lid=params.get('list_id','')
                r=requests.get(f'{self.BASE_URL}/{lid}/tasks',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_task':
                lid=params.get('list_id','')
                t=params.get('title','')
                d={'title':t,'status':params.get('status','notStarted')}
                r=requests.post(f'{self.BASE_URL}/{lid}/tasks',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='update_task':
                lid=params.get('list_id','')
                tid=params.get('task_id','')
                d=params.get('data',{})
                r=requests.patch(f'{self.BASE_URL}/{lid}/tasks/{tid}',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='mark_complete':
                lid=params.get('list_id','')
                tid=params.get('task_id','')
                r=requests.patch(f'{self.BASE_URL}/{lid}/tasks/{tid}',json={'status':'completed'},headers=h,timeout=self.timeout)
                return {'completed':r.status_code==200}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
