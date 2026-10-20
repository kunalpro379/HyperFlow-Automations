"""Compression Integration"""
import sys,os,zipfile,gzip,shutil
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def validate_credentials(self)->bool:
        return True
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='zip_files':
                fs=params.get('files',[])
                zp=params.get('output','archive.zip')
                with zipfile.ZipFile(zp,'w') as z:
                    for f in fs:z.write(f,arcname=os.path.basename(f))
                return {'status':'compressed','output':zp,'file_count':len(fs)}
            elif action=='unzip':
                zp=params.get('zip_path','')
                od=params.get('output_dir','.')
                with zipfile.ZipFile(zp,'r') as z:z.extractall(od)
                return {'status':'extracted','output':od}
            elif action=='gzip_file':
                fp=params.get('file_path','')
                op=params.get('output',fp+'.gz')
                with open(fp,'rb') as f_in:
                    with gzip.open(op,'wb') as f_out:shutil.copyfileobj(f_in,f_out)
                return {'status':'compressed','output':op}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
