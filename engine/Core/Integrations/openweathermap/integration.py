"""OpenWeatherMap Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.openweathermap.org'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/data/2.5/weather?q=London&appid={self.api_key}',timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='current_weather':
                city=params.get('city','')
                r=requests.get(f'{self.BASE_URL}/data/2.5/weather?q={city}&appid={self.api_key}&units=metric',timeout=self.timeout)
                return r.json()
            elif action=='forecast':
                city=params.get('city','')
                r=requests.get(f'{self.BASE_URL}/data/2.5/forecast?q={city}&appid={self.api_key}&units=metric',timeout=self.timeout)
                return r.json()
            elif action=='air_quality':
                lat=params.get('lat','')
                lon=params.get('lon','')
                r=requests.get(f'{self.BASE_URL}/data/2.5/air_pollution?lat={lat}&lon={lon}&appid={self.api_key}',timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
