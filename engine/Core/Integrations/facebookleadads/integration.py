"""Facebook Lead Ads Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://graph.instagram.com'
    def __init__(self,c):
        super().__init__(c)
        self.token=c.get('token','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/me',params={'access_token':self.token},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='get_leads':
                aid=params.get('ad_account_id','')
                fid=params.get('form_id','')
                r=requests.get(f'{self.BASE_URL}/act_{aid}/leadgen_forms/{fid}/leads',params={'access_token':self.token},timeout=self.timeout)
                return r.json()
            elif action=='get_lead':
                lid=params.get('lead_id','')
                r=requests.get(f'{self.BASE_URL}/{lid}',params={'access_token':self.token,'fields':'id,created_time,field_data'},timeout=self.timeout)
                return r.json()
            elif action=='list_forms':
                aid=params.get('ad_account_id','')
                r=requests.get(f'{self.BASE_URL}/act_{aid}/leadgen_forms',params={'access_token':self.token},timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
