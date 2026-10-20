"""Paddle Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.paddle.com/v1'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/products',headers={'Authorization':f'Bearer {self.api_key}'},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_key}'}
            if action=='list_products':
                r=requests.get(f'{self.BASE_URL}/products',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_product':
                product_id=params.get('product_id','')
                r=requests.get(f'{self.BASE_URL}/products/{product_id}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_transactions':
                r=requests.get(f'{self.BASE_URL}/transactions',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_checkout':
                r=requests.post(f'{self.BASE_URL}/checkout',json=params.get('data',{}),headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
