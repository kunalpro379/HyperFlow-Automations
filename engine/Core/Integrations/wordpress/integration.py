"""WordPress"""
import requests,sys,os,base64
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.url=c.get('url','').rstrip('/')
        self.username=c.get('username','')
        self.password=c.get('password','')
        auth_str=base64.b64encode(f'{self.username}:{self.password}'.encode()).decode()
        self.headers={'Authorization':f'Basic {auth_str}','Content-Type':'application/json'}
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.url}/wp-json/wp/v2/users/me',headers=self.headers,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action.lower()=='create_post':
                r=requests.post(f'{self.url}/wp-json/wp/v2/posts',headers=self.headers,json={'title':params.get('title'),'content':params.get('content'),'status':'draft'},timeout=self.timeout)
                return r.json()
            elif action.lower()=='list_posts':
                r=requests.get(f'{self.url}/wp-json/wp/v2/posts',headers=self.headers,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
