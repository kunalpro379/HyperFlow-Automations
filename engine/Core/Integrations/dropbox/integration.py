"""Dropbox Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.dropboxapi.com/2'
    def __init__(self,c):
        super().__init__(c)
        self.token=c.get('token','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.token}'}
            r=requests.post(f'{self.BASE_URL}/users/get_current_account',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.token}','Content-Type':'application/json'}
            if action=='list_files':
                p=params.get('path','/')
                d={'path':p}
                r=requests.post(f'{self.BASE_URL}/files/list_folder',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='upload_file':
                p=params.get('path','')
                c=params.get('content','')
                h2={'Authorization':f'Bearer {self.token}','Content-Type':'application/octet-stream','Dropbox-API-Arg':f'{{"path":"{p}"}}'}
                r=requests.post(f'{self.BASE_URL}/files/upload',data=c,headers=h2,timeout=self.timeout)
                return r.json()
            elif action=='delete_file':
                p=params.get('path','')
                d={'path':p}
                r=requests.post(f'{self.BASE_URL}/files/delete_v2',json=d,headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
