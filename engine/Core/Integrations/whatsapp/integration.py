"""WhatsApp Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://graph.instagram.com/v18.0'
    def __init__(self,c):
        super().__init__(c)
        self.token=c.get('token','')
        self.phone_id=c.get('phone_id','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/{self.phone_id}?access_token={self.token}',timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action.lower()=='send_message':
                r=requests.post(f'{self.BASE_URL}/{self.phone_id}/messages',
                    json={'messaging_product':'whatsapp','to':params.get('to'),'type':'text','text':{'body':params.get('body')}},
                    params={'access_token':self.token},timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
