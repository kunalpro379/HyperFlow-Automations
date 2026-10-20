"""Odoo Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.url=c.get('url','')
        self.db=c.get('database','')
        self.user=c.get('user','')
        self.password=c.get('password','')
        self.token=''
    def validate_credentials(self)->bool:
        try:
            r=requests.post(f'{self.url}/api/auth/login',json={'db':self.db,'login':self.user,'password':self.password},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def _get_token(self)->str:
        r=requests.post(f'{self.url}/api/auth/login',json={'db':self.db,'login':self.user,'password':self.password},timeout=self.timeout)
        self.token=r.json()['uid']
        return self.token
    def execute(self,action:str,params:dict)->dict:
        try:
            if not self.token:self._get_token()
            h={'Authorization':f'Bearer {self.token}'}
            if action=='search':
                model=params.get('model','')
                r=requests.post(f'{self.url}/api/resource/{model}/search',json=params.get('filter',{}),headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create':
                model=params.get('model','')
                r=requests.post(f'{self.url}/api/resource/{model}',json=params.get('data',{}),headers=h,timeout=self.timeout)
                return r.json()
            elif action=='read':
                model=params.get('model','')
                record_id=params.get('record_id','')
                r=requests.get(f'{self.url}/api/resource/{model}/{record_id}',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
