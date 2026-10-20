"""Ghost Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.base_url=c.get('base_url','')
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Ghost {self.api_key}'}
            r=requests.get(f'{self.base_url}/ghost/api/v3/admin/posts',headers=h,timeout=self.timeout)
            return r.status_code in[200,401]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Ghost {self.api_key}','Content-Type':'application/json'}
            if action=='create_post':
                d={'posts':[{'title':params.get('title',''),'html':params.get('content',''),'status':'draft'}]}
                r=requests.post(f'{self.base_url}/ghost/api/v3/admin/posts',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_posts':
                r=requests.get(f'{self.base_url}/ghost/api/v3/admin/posts',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_post':
                pid=params.get('post_id','')
                r=requests.get(f'{self.base_url}/ghost/api/v3/admin/posts/{pid}',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
