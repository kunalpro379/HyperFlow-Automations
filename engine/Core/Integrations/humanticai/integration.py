"""Humantics AI Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.humanticai.com'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.api_key}'}
            r=requests.get(f'{self.BASE_URL}/health',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_key}','Content-Type':'application/json'}
            if action=='analyze_sentiment':
                txt=params.get('text','')
                r=requests.post(f'{self.BASE_URL}/sentiment',json={'text':txt},headers=h,timeout=self.timeout)
                return r.json()
            elif action=='extract_entities':
                txt=params.get('text','')
                r=requests.post(f'{self.BASE_URL}/entities',json={'text':txt},headers=h,timeout=self.timeout)
                return r.json()
            elif action=='classify_text':
                txt=params.get('text','')
                cat=params.get('categories',[])
                r=requests.post(f'{self.BASE_URL}/classify',json={'text':txt,'categories':cat},headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
