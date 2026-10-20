"""ReadPDF Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def execute(self,action:str,params:dict)->dict:
        try:
            import PyPDF2
            if action=='extract_text':
                fp=params.get('file_path','')
                with open(fp,'rb') as f:
                    reader=PyPDF2.PdfReader(f)
                    text=''.join(p.extract_text() for p in reader.pages)
                return {'text':text,'pages':len(reader.pages)}
            elif action=='get_metadata':
                fp=params.get('file_path','')
                with open(fp,'rb') as f:
                    reader=PyPDF2.PdfReader(f)
                    return {'pages':len(reader.pages),'metadata':reader.metadata}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
    def validate_credentials(self)->bool:return True
