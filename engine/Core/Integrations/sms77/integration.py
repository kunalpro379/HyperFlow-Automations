"""SMS77 Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.sms77.io'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/balance',params={'api_key':self.api_key},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='send_sms':
                r=requests.post(f'{self.BASE_URL}/sms/send',data={'api_key':self.api_key,'to':params.get('to'),'text':params.get('text')},timeout=self.timeout)
                return {'success':r.status_code==200,'response':r.text}
            elif action=='get_balance':
                r=requests.get(f'{self.BASE_URL}/balance',params={'api_key':self.api_key},timeout=self.timeout)
                return r.json()
            elif action=='check_price':
                r=requests.get(f'{self.BASE_URL}/price/sms',params={'api_key':self.api_key,'to':params.get('to')},timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
