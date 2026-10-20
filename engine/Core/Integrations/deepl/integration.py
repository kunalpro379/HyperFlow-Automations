"""DeepL Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api-free.deepl.com/v2'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            d={'texts':['test'],'target_lang':'EN'}
            r=requests.post(f'{self.BASE_URL}/translate',data=d,headers={'Authorization':f'DeepL-Auth-Key {self.api_key}'},timeout=self.timeout)
            return r.status_code in[200,401]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'DeepL-Auth-Key {self.api_key}'}
            if action=='translate':
                txt=params.get('text','')
                tl=params.get('target_language','EN')
                d={'texts':[txt],'target_lang':tl}
                r=requests.post(f'{self.BASE_URL}/translate',data=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_languages':
                r=requests.get(f'{self.BASE_URL}/languages',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
