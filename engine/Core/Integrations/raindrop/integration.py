"""Raindrop Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.raindrop.io/rest/v1'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/collections',headers={'Authorization':f'Bearer {self.api_key}'},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_key}'}
            if action=='list_collections':
                r=requests.get(f'{self.BASE_URL}/collections',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_bookmark':
                r=requests.post(f'{self.BASE_URL}/raindrops',json={'item':params.get('data',{})},headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_bookmarks':
                collection_id=params.get('collection_id','')
                r=requests.get(f'{self.BASE_URL}/collections/{collection_id}/raindrops',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
