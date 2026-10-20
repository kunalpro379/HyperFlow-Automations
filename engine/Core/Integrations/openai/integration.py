"""OpenAI Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.openai.com/v1'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/models',headers={'Authorization':f'Bearer {self.api_key}'},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_key}','Content-Type':'application/json'}
            if action=='chat':
                r=requests.post(f'{self.BASE_URL}/chat/completions',json={'model':'gpt-3.5-turbo','messages':params.get('messages',[]),'temperature':params.get('temperature',0.7)},headers=h,timeout=self.timeout)
                return r.json()
            elif action=='completion':
                r=requests.post(f'{self.BASE_URL}/completions',json={'model':'text-davinci-003','prompt':params.get('prompt',''),'max_tokens':params.get('max_tokens',256)},headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_models':
                r=requests.get(f'{self.BASE_URL}/models',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='embeddings':
                r=requests.post(f'{self.BASE_URL}/embeddings',json={'model':'text-embedding-ada-002','input':params.get('text','')},headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
