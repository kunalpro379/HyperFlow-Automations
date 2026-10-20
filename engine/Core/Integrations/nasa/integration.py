"""NASA Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.nasa.gov'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/planetary/apod?api_key={self.api_key}',timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='apod':
                d=params.get('date','')
                r=requests.get(f'{self.BASE_URL}/planetary/apod?api_key={self.api_key}&date={d}',timeout=self.timeout)
                return r.json()
            elif action=='asteroid_neo_feed':
                sd=params.get('start_date','')
                ed=params.get('end_date','')
                r=requests.get(f'{self.BASE_URL}/neo/rest/v1/feed?start_date={sd}&end_date={ed}&api_key={self.api_key}',timeout=self.timeout)
                return r.json()
            elif action=='asteroid_neo_browse':
                r=requests.get(f'{self.BASE_URL}/neo/rest/v1/neo/browse?api_key={self.api_key}',timeout=self.timeout)
                return r.json()
            elif action=='asteroid_neo_lookup':
                aid=params.get('asteroid_id','')
                r=requests.get(f'{self.BASE_URL}/neo/rest/v1/neo/{aid}?api_key={self.api_key}',timeout=self.timeout)
                return r.json()
            elif action=='donki_cme':
                sd=params.get('start_date','')
                r=requests.get(f'{self.BASE_URL}/DONKI/CMEAnalysis?startDate={sd}&api_key={self.api_key}',timeout=self.timeout)
                return r.json()
            elif action=='donki_solar_flare':
                sd=params.get('start_date','')
                r=requests.get(f'{self.BASE_URL}/DONKI/SolarFlares?startDate={sd}&api_key={self.api_key}',timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
