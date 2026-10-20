"""Marketstack Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.marketstack.com/v1'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/exchanges?access_key={self.api_key}&limit=1',timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='get_eod':
                s=params.get('symbols','')
                d=params.get('date','')
                r=requests.get(f'{self.BASE_URL}/eod?access_key={self.api_key}&symbols={s}&date={d}',timeout=self.timeout)
                return r.json()
            elif action=='get_exchanges':
                r=requests.get(f'{self.BASE_URL}/exchanges?access_key={self.api_key}',timeout=self.timeout)
                return r.json()
            elif action=='get_tickers':
                ex=params.get('exchange','')
                r=requests.get(f'{self.BASE_URL}/tickers?access_key={self.api_key}&exchange={ex}',timeout=self.timeout)
                return r.json()
            elif action=='get_intraday':
                s=params.get('symbols','')
                r=requests.get(f'{self.BASE_URL}/intraday?access_key={self.api_key}&symbols={s}',timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
