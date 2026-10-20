"""Facebook2 Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://graph.facebook.com/v18.0'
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
            if action=='get_user_info':
                r=requests.get(f'{self.BASE_URL}/me',params={'access_token':self.token,'fields':'id,name,email'},timeout=self.timeout)
                return r.json()
            elif action=='get_page_analytics':
                pid=params.get('page_id','')
                r=requests.get(f'{self.BASE_URL}/{pid}/insights',params={'access_token':self.token,'metric':'page_views,page_engaged_users'},timeout=self.timeout)
                return r.json()
            elif action=='create_ad_campaign':
                aid=params.get('account_id','')
                d={'name':params.get('name',''),'objective':params.get('objective','')}
                r=requests.post(f'{self.BASE_URL}/act_{aid}/campaigns',json=d,params={'access_token':self.token},timeout=self.timeout)
                return r.json()
            elif action=='list_ad_accounts':
                r=requests.get(f'{self.BASE_URL}/me/adaccounts',params={'access_token':self.token},timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
