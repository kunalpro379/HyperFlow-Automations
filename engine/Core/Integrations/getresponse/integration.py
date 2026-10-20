"""GetResponse Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.getresponse.com/v3'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            h={'X-Auth-Token':f'Bearer {self.api_key}'}
            r=requests.get(f'{self.BASE_URL}/accounts',headers=h,timeout=self.timeout)
            return r.status_code in[200,401]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'X-Auth-Token':f'Bearer {self.api_key}','Content-Type':'application/json'}
            if action=='add_contact':
                d={'email':params.get('email',''),'name':params.get('name',''),'campaign':{'campaignId':params.get('campaign_id','')}}
                r=requests.post(f'{self.BASE_URL}/contacts',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_contacts':
                r=requests.get(f'{self.BASE_URL}/contacts',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='send_campaign':
                d={'subject':params.get('subject',''),'content':params.get('content',''),'campaignId':params.get('campaign_id','')}
                r=requests.post(f'{self.BASE_URL}/campaigns/{params.get("campaign_id","")}/messages',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_campaigns':
                r=requests.get(f'{self.BASE_URL}/campaigns',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
