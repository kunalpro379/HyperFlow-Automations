"""Salesforce Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.instance=c.get('instance','')
        self.client_id=c.get('client_id','')
        self.client_secret=c.get('client_secret','')
        self.username=c.get('username','')
        self.password=c.get('password','')
        self.access_token=c.get('access_token','')
    def validate_credentials(self)->bool:
        try:
            if not self.access_token:self._get_access_token()
            r=requests.get(f'https://{self.instance}.salesforce.com/services/data/v57.0/sobjects',headers={'Authorization':f'Bearer {self.access_token}'},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def _get_access_token(self)->str:
        r=requests.post(f'https://{self.instance}.salesforce.com/services/oauth2/token',data={'grant_type':'password','client_id':self.client_id,'client_secret':self.client_secret,'username':self.username,'password':self.password},timeout=self.timeout)
        self.access_token=r.json()['access_token']
        return self.access_token
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.access_token}'}
            sobject=params.get('sobject','Account')
            if action=='create':
                r=requests.post(f'https://{self.instance}.salesforce.com/services/data/v57.0/sobjects/{sobject}',json=params.get('data',{}),headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get':
                record_id=params.get('record_id','')
                r=requests.get(f'https://{self.instance}.salesforce.com/services/data/v57.0/sobjects/{sobject}/{record_id}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='update':
                record_id=params.get('record_id','')
                r=requests.patch(f'https://{self.instance}.salesforce.com/services/data/v57.0/sobjects/{sobject}/{record_id}',json=params.get('data',{}),headers=h,timeout=self.timeout)
                return {'updated':r.status_code==204}
            elif action=='delete':
                record_id=params.get('record_id','')
                requests.delete(f'https://{self.instance}.salesforce.com/services/data/v57.0/sobjects/{sobject}/{record_id}',headers=h,timeout=self.timeout)
                return {'deleted':True}
            elif action=='query':
                soql=params.get('soql','')
                r=requests.get(f'https://{self.instance}.salesforce.com/services/data/v57.0/query?q={soql}',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
