"""Azure Storage Integration"""
import azure.storage.blob,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.connection_string=c.get('connection_string','')
        self.account_name=c.get('account_name','')
        self.account_key=c.get('account_key','')
    def validate_credentials(self)->bool:
        try:
            if self.connection_string:
                cl=azure.storage.blob.BlobServiceClient.from_connection_string(self.connection_string)
            else:
                cl=azure.storage.blob.BlobServiceClient(f'https://{self.account_name}.blob.core.windows.net',self.account_key)
            cl.list_containers()
            return True
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if self.connection_string:
                cl=azure.storage.blob.BlobServiceClient.from_connection_string(self.connection_string)
            else:
                cl=azure.storage.blob.BlobServiceClient(f'https://{self.account_name}.blob.core.windows.net',self.account_key)
            if action=='list_containers':
                r=list(cl.list_containers())
                return {'containers':[x.name for x in r]}
            elif action=='list_blobs':
                cn=params.get('container','')
                cc=cl.get_container_client(cn)
                r=list(cc.list_blobs())
                return {'blobs':[x.name for x in r]}
            elif action=='upload_blob':
                cn=params.get('container','')
                bn=params.get('blob_name','')
                d=params.get('data',b'')
                cc=cl.get_container_client(cn)
                cc.upload_blob(bn,d,overwrite=True)
                return {'uploaded':True}
            elif action=='download_blob':
                cn=params.get('container','')
                bn=params.get('blob_name','')
                cc=cl.get_container_client(cn)
                bc=cc.get_blob_client(bn)
                r=bc.download_blob()
                return {'data':r.readall()}
            elif action=='delete_blob':
                cn=params.get('container','')
                bn=params.get('blob_name','')
                cc=cl.get_container_client(cn)
                cc.delete_blob(bn)
                return {'deleted':True}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
