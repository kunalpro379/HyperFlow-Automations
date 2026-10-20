"""Notion Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.notion.com/v1'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/search',headers={'Authorization':f'Bearer {self.api_key}','Notion-Version':'2022-06-28'},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_key}','Notion-Version':'2022-06-28','Content-Type':'application/json'}
            if action=='search':
                r=requests.post(f'{self.BASE_URL}/search',json={'query':params.get('query','')},headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_database':
                db_id=params.get('database_id','')
                r=requests.get(f'{self.BASE_URL}/databases/{db_id}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='query_database':
                db_id=params.get('database_id','')
                r=requests.post(f'{self.BASE_URL}/databases/{db_id}/query',json=params.get('filter',{}),headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_page':
                r=requests.post(f'{self.BASE_URL}/pages',json=params.get('data',{}),headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
