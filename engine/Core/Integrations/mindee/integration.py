"""Mindee Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.mindee.net/v1'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Token {self.api_key}'}
            r=requests.get(f'{self.BASE_URL}/products',headers=h,timeout=self.timeout)
            return r.status_code in[200,401]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Token {self.api_key}'}
            if action=='extract_invoice':
                f=params.get('file_path','')
                with open(f,'rb') as x:
                    files={'file':(os.path.basename(f),x,'application/pdf')}
                    r=requests.post(f'{self.BASE_URL}/products/invoices/v3/predict',headers=h,files=files,timeout=self.timeout)
                return r.json()
            elif action=='extract_receipt':
                f=params.get('file_path','')
                with open(f,'rb') as x:
                    files={'file':(os.path.basename(f),x,'application/pdf')}
                    r=requests.post(f'{self.BASE_URL}/products/expense_receipts/v5/predict',headers=h,files=files,timeout=self.timeout)
                return r.json()
            elif action=='extract_document':
                f=params.get('file_path','')
                t=params.get('doc_type','invoice')
                with open(f,'rb') as x:
                    files={'file':(os.path.basename(f),x,'application/pdf')}
                    r=requests.post(f'{self.BASE_URL}/products/{t}/v3/predict',headers=h,files=files,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
