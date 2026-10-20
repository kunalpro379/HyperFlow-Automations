"""Google Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'https://www.googleapis.com/discovery/v1/apis',params={'key':self.api_key},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='search':
                q=params.get('query','')
                r=requests.get('https://www.googleapis.com/customsearch/v1',params={'q':q,'key':self.api_key},timeout=self.timeout)
                return r.json()
            elif action=='get_maps':
                loc=params.get('location','')
                r=requests.get('https://maps.googleapis.com/maps/api/geocode/json',params={'address':loc,'key':self.api_key},timeout=self.timeout)
                return r.json()
            elif action=='translate':
                txt=params.get('text','')
                tgt=params.get('target_language','en')
                d={'q':[txt],'target_language':tgt}
                r=requests.post('https://translation.googleapis.com/language/translate/v2',params={'key':self.api_key},json=d,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
