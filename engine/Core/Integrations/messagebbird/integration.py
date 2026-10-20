"""MessageBird Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://rest.messagebird.com'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'AccessKey {self.api_key}'}
            r=requests.get(f'{self.BASE_URL}/balance',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'AccessKey {self.api_key}','Content-Type':'application/x-www-form-urlencoded'}
            if action=='send_sms':
                o=params.get('originator','')
                n=params.get('recipients',[])
                m=params.get('body','')
                d={'originator':o,'recipients':','.join(n),'body':m}
                r=requests.post(f'{self.BASE_URL}/messages',headers=h,data=d,timeout=self.timeout)
                return r.json()
            elif action=='get_balance':
                h2={'Authorization':f'AccessKey {self.api_key}'}
                r=requests.get(f'{self.BASE_URL}/balance',headers=h2,timeout=self.timeout)
                return r.json()
            elif action=='list_messages':
                h2={'Authorization':f'AccessKey {self.api_key}'}
                r=requests.get(f'{self.BASE_URL}/messages',headers=h2,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
