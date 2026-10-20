"""CustomerIo Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.customer.io'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.api_key}'}
            r=requests.get(f'{self.BASE_URL}/v1/customers',headers=h,timeout=self.timeout)
            return r.status_code in[200,401]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_key}','Content-Type':'application/json'}
            if action=='identify_customer':
                cid=params.get('customer_id','')
                em=params.get('email','')
                d={'customer_id':cid,'email':em}
                r=requests.post(f'{self.BASE_URL}/v1/customers/{cid}',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='track_event':
                cid=params.get('customer_id','')
                evt=params.get('event','')
                d={'event_name':evt,'data':params.get('data',{})}
                r=requests.post(f'{self.BASE_URL}/v1/customers/{cid}/events',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_customers':
                r=requests.get(f'{self.BASE_URL}/v1/customers',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
