"""Mistral AI Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.mistral.ai/v0.0'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.api_key}'}
            r=requests.get(f'{self.BASE_URL}/models',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_key}','Content-Type':'application/json'}
            if action=='chat':
                m=params.get('model','mistral-tiny')
                msg=params.get('messages',[])
                t=params.get('temperature',0.7)
                r=requests.post(f'{self.BASE_URL}/chat/completions',json={'model':m,'messages':msg,'temperature':t},headers=h,timeout=self.timeout)
                return r.json()
            elif action=='completions':
                m=params.get('model','mistral-tiny')
                p=params.get('prompt','')
                mt=params.get('max_tokens',1024)
                r=requests.post(f'{self.BASE_URL}/completions',json={'model':m,'prompt':p,'max_tokens':mt},headers=h,timeout=self.timeout)
                return r.json()
            elif action=='embeddings':
                m=params.get('model','mistral-embed')
                tx=params.get('input','')
                r=requests.post(f'{self.BASE_URL}/embeddings',json={'model':m,'input':tx},headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_models':
                r=requests.get(f'{self.BASE_URL}/models',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
