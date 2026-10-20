"""PayPal Integration"""
import requests,sys,os,base64
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.paypal.com'
    def __init__(self,c):
        super().__init__(c)
        self.client_id=c.get('client_id','')
        self.client_secret=c.get('client_secret','')
        self.mode=c.get('mode','sandbox')
        if self.mode=='sandbox':
            self.BASE_URL='https://api.sandbox.paypal.com'
    def validate_credentials(self)->bool:
        try:
            self._get_access_token()
            return True
        except:return False
    def _get_access_token(self)->str:
        auth=base64.b64encode(f'{self.client_id}:{self.client_secret}'.encode()).decode()
        r=requests.post(f'{self.BASE_URL}/v1/oauth2/token',headers={'Authorization':f'Basic {auth}'},data={'grant_type':'client_credentials'},timeout=self.timeout)
        return r.json()['access_token']
    def execute(self,action:str,params:dict)->dict:
        try:
            token=self._get_access_token()
            h={'Authorization':f'Bearer {token}'}
            if action=='create_payment':
                r=requests.post(f'{self.BASE_URL}/v1/payments/payment',json=params.get('data',{}),headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_payment':
                payment_id=params.get('payment_id','')
                r=requests.get(f'{self.BASE_URL}/v1/payments/payment/{payment_id}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_payments':
                r=requests.get(f'{self.BASE_URL}/v1/payments/payment',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_invoice':
                r=requests.post(f'{self.BASE_URL}/v2/invoicing/invoices',json=params.get('data',{}),headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
