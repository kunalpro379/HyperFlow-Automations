"""Medium Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.medium.com/v1'
    def __init__(self,c):
        super().__init__(c)
        self.access_token=c.get('access_token','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.access_token}'}
            r=requests.get(f'{self.BASE_URL}/me',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.access_token}','Content-Type':'application/json'}
            if action=='get_user':
                r=requests.get(f'{self.BASE_URL}/me',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_post':
                uid=params.get('user_id','')
                t=params.get('title','')
                c=params.get('content','')
                pub=params.get('publication_id','')
                d={'title':t,'content':c,'contentFormat':'html','publishStatus':'public'}
                if pub:d['publicationId']=pub
                url=f'{self.BASE_URL}/users/{uid}/posts'if not pub else f'{self.BASE_URL}/publications/{pub}/posts'
                r=requests.post(url,json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_publications':
                uid=params.get('user_id','')
                r=requests.get(f'{self.BASE_URL}/users/{uid}/publications',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_posts':
                uid=params.get('user_id','')
                r=requests.get(f'{self.BASE_URL}/users/{uid}/posts',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
