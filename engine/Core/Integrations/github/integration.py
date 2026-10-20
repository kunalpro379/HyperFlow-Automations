"""Github Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.github.com'
    def __init__(self,c):
        super().__init__(c)
        self.token=c.get('token','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'token {self.token}'}
            r=requests.get(f'{self.BASE_URL}/user',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'token {self.token}','Content-Type':'application/json'}
            if action=='create_issue':
                o=params.get('owner','')
                r=params.get('repo','')
                d={'title':params.get('title',''),'body':params.get('description','')}
                res=requests.post(f'{self.BASE_URL}/repos/{o}/{r}/issues',json=d,headers=h,timeout=self.timeout)
                return res.json()
            elif action=='list_issues':
                o=params.get('owner','')
                r=params.get('repo','')
                res=requests.get(f'{self.BASE_URL}/repos/{o}/{r}/issues',headers=h,timeout=self.timeout)
                return res.json()
            elif action=='create_pr':
                o=params.get('owner','')
                r=params.get('repo','')
                d={'title':params.get('title',''),'head':params.get('head',''),'base':params.get('base','')}
                res=requests.post(f'{self.BASE_URL}/repos/{o}/{r}/pulls',json=d,headers=h,timeout=self.timeout)
                return res.json()
            elif action=='get_user':
                u=params.get('username','')
                res=requests.get(f'{self.BASE_URL}/users/{u}',headers=h,timeout=self.timeout)
                return res.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
