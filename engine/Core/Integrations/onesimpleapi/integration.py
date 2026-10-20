"""OneSimpleApi Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.onesimpleapi.com'
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='currency_convert':
                from_currency=params.get('from','USD')
                to_currency=params.get('to','EUR')
                amount=params.get('amount',1)
                r=requests.get(f'{self.BASE_URL}/currency?from={from_currency}&to={to_currency}&amount={amount}',timeout=self.timeout)
                return r.json()
            elif action=='ip_info':
                ip=params.get('ip','')
                r=requests.get(f'{self.BASE_URL}/ip?ip={ip}',timeout=self.timeout)
                return r.json()
            elif action=='dns_lookup':
                domain=params.get('domain','')
                r=requests.get(f'{self.BASE_URL}/dns?domain={domain}',timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
    def validate_credentials(self)->bool:return True
