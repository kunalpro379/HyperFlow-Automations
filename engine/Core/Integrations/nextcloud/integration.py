"""Nextcloud Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.url=c.get('url','')
        self.username=c.get('username','')
        self.password=c.get('password','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.url}/remote.php/dav/',auth=(self.username,self.password),timeout=self.timeout)
            return r.status_code in[200,401]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            a=(self.username,self.password)
            if action=='list_files':
                p=params.get('path','/')
                r=requests.get(f'{self.url}/remote.php/dav/files/{self.username}{p}',auth=a,timeout=self.timeout)
                return {'files':[x.tag for x in r.text] if r.status_code==207 else[]}
            elif action=='upload_file':
                p=params.get('path','/')
                d=params.get('data',b'')
                r=requests.put(f'{self.url}/remote.php/dav/files/{self.username}{p}',data=d,auth=a,timeout=self.timeout)
                return {'uploaded':r.status_code==201}
            elif action=='download_file':
                p=params.get('path','/')
                r=requests.get(f'{self.url}/remote.php/dav/files/{self.username}{p}',auth=a,timeout=self.timeout)
                return {'content':r.content if r.status_code==200 else None}
            elif action=='delete_file':
                p=params.get('path','/')
                r=requests.delete(f'{self.url}/remote.php/dav/files/{self.username}{p}',auth=a,timeout=self.timeout)
                return {'deleted':r.status_code==204}
            elif action=='create_folder':
                p=params.get('path','/')
                r=requests.request('MKCOL',f'{self.url}/remote.php/dav/files/{self.username}{p}',auth=a,timeout=self.timeout)
                return {'created':r.status_code==201}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
