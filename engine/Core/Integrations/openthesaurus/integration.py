"""OpenThesaurus Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://www.openthesaurus.de/api/0.1'
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='get_synonyms':
                word=params.get('word','')
                r=requests.get(f'{self.BASE_URL}/synonyms/{word}',timeout=self.timeout)
                return r.json() if r.status_code==200 else {'error':'Not found'}
            elif action=='search':
                query=params.get('query','')
                r=requests.get(f'{self.BASE_URL}/search?q={query}',timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
    def validate_credentials(self)->bool:return True
