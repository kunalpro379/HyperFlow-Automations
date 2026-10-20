"""Microsoft OneDrive Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://graph.microsoft.com/v1.0'
    def __init__(self,c):
        super().__init__(c)
        self.access_token=c.get('access_token','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.access_token}'}
            r=requests.get(f'{self.BASE_URL}/me/drive/root',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.access_token}'}
            if action=='list_files':
                p=params.get('path','/')
                r=requests.get(f'{self.BASE_URL}/me/drive/root:/{p}:/children',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='upload_file':
                p=params.get('path','/')
                fn=params.get('filename','file')
                d=params.get('data',b'')
                h['Content-Type']='application/octet-stream'
                r=requests.put(f'{self.BASE_URL}/me/drive/root:/{p}/{fn}:/content',data=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='download_file':
                p=params.get('path','/')
                r=requests.get(f'{self.BASE_URL}/me/drive/root:/{p}:/content',headers=h,timeout=self.timeout)
                return {'content':r.content if r.status_code==200 else None}
            elif action=='delete_file':
                p=params.get('path','/')
                r=requests.delete(f'{self.BASE_URL}/me/drive/root:/{p}',headers=h,timeout=self.timeout)
                return {'deleted':r.status_code==204}
            elif action=='create_folder':
                p=params.get('path','/')
                fn=params.get('folder_name','NewFolder')
                d={'name':fn,'folder':{}}
                r=requests.post(f'{self.BASE_URL}/me/drive/root:/{p}:/children',json=d,headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
