"""Figma Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.figma.com/v1'
    def __init__(self,c):
        super().__init__(c)
        self.token=c.get('token','')
    def validate_credentials(self)->bool:
        try:
            h={'X-Figma-Token':self.token}
            r=requests.get(f'{self.BASE_URL}/me',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'X-Figma-Token':self.token}
            if action=='get_file':
                fid=params.get('file_id','')
                r=requests.get(f'{self.BASE_URL}/files/{fid}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_projects':
                tid=params.get('team_id','')
                r=requests.get(f'{self.BASE_URL}/teams/{tid}/projects',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_comments':
                fid=params.get('file_id','')
                r=requests.get(f'{self.BASE_URL}/files/{fid}/comments',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_comment':
                fid=params.get('file_id','')
                d={'message':params.get('message',''),'client_meta':{'node_id':params.get('node_id','')}}
                r=requests.post(f'{self.BASE_URL}/files/{fid}/comments',json=d,headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
