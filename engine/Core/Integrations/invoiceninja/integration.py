"""InvoiceNinja Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.url=c.get('url','https://invoiceninja.com')
        self.api_token=c.get('api_token','')
    def validate_credentials(self)->bool:
        try:
            h={'X-API-TOKEN':self.api_token,'X-Requested-With':'XMLHttpRequest'}
            r=requests.get(f'{self.url}/api/v1/clients?limit=1',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'X-API-TOKEN':self.api_token,'X-Requested-With':'XMLHttpRequest','Content-Type':'application/json'}
            if action=='create_invoice':
                cn=params.get('client_id','')
                li=params.get('line_items',[])
                d={'client_id':cn,'line_items':li}
                r=requests.post(f'{self.url}/api/v1/invoices',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_invoice':
                inv_id=params.get('invoice_id','')
                r=requests.get(f'{self.url}/api/v1/invoices/{inv_id}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_invoices':
                r=requests.get(f'{self.url}/api/v1/invoices',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
