"""FTP Integration"""
import ftplib,sys,os,io
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.host=c.get('host','')
        self.user=c.get('username','')
        self.pwd=c.get('password','')
    def validate_credentials(self)->bool:
        try:
            f=ftplib.FTP(self.host,self.user,self.pwd)
            f.quit()
            return True
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            f=ftplib.FTP(self.host,self.user,self.pwd)
            if action=='list_files':
                p=params.get('path','/')
                lst=f.nlst(p)
                f.quit()
                return {'files':lst}
            elif action=='upload_file':
                lf=params.get('local_file','')
                rf=params.get('remote_file','')
                with open(lf,'rb') as fp:f.storbinary(f'STOR {rf}',fp)
                f.quit()
                return {'status':'uploaded','file':rf}
            elif action=='download_file':
                rf=params.get('remote_file','')
                bf=io.BytesIO()
                f.retrbinary(f'RETR {rf}',bf.write)
                f.quit()
                return {'status':'downloaded','data':bf.getvalue().decode('utf-8','ignore')}
            elif action=='delete_file':
                rf=params.get('remote_file','')
                f.delete(rf)
                f.quit()
                return {'status':'deleted','file':rf}
            else:f.quit();return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
