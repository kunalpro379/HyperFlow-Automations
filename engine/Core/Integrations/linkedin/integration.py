"""LinkedIn Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.linkedin.com/v2'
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
            if action=='create_post':
                t=params.get('text','')
                v=params.get('visibility','PUBLIC')
                d={'commentary':t,'visibility':v}
                r=requests.post(f'{self.BASE_URL}/posts',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_profile':
                r=requests.get(f'{self.BASE_URL}/me?projection=(id,firstName,lastName,profilePicture(displayImage))',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_connections':
                r=requests.get(f'{self.BASE_URL}/connections?q=viewer',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='share_article':
                u=params.get('url','')
                t=params.get('title','')
                d={'content':{'contentCategory':'ARTICLE','contentUrl':u,'title':t},'distribution':{'linkedInDistributionTarget':{}},'visibility':{'code':'PUBLIC'}}
                r=requests.post(f'{self.BASE_URL}/ugcPosts',json=d,headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
