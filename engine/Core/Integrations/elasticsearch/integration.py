"""Elasticsearch Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.base_url=c.get('base_url','http://localhost:9200')
        self.user=c.get('username','')
        self.pwd=c.get('password','')
    def validate_credentials(self)->bool:
        try:
            h={}
            if self.user and self.pwd:h={'Authorization':f'Basic '+__import__('base64').b64encode(f'{self.user}:{self.pwd}'.encode()).decode()}
            r=requests.get(f'{self.base_url}/',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={}
            if self.user and self.pwd:h={'Authorization':f'Basic '+__import__('base64').b64encode(f'{self.user}:{self.pwd}'.encode()).decode()}
            if action=='index_document':
                idx=params.get('index','')
                d=params.get('document',{})
                r=requests.post(f'{self.base_url}/{idx}/_doc',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='search':
                idx=params.get('index','')
                q=params.get('query',{})
                r=requests.get(f'{self.base_url}/{idx}/_search',json=q,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='delete_document':
                idx=params.get('index','')
                did=params.get('doc_id','')
                r=requests.delete(f'{self.base_url}/{idx}/_doc/{did}',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
