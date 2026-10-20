"""Line Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.line.me/v2/bot'
    def __init__(self,c):
        super().__init__(c)
        self.channel_access_token=c.get('channel_access_token','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.channel_access_token}'}
            r=requests.get(f'{self.BASE_URL}/profile',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.channel_access_token}','Content-Type':'application/json'}
            if action=='send_message':
                uid=params.get('user_id','')
                msg=params.get('message','')
                d={'to':uid,'messages':[{'type':'text','text':msg}]}
                r=requests.post(f'{self.BASE_URL}/message/push',json=d,headers=h,timeout=self.timeout)
                return {'sent':r.status_code==200}
            elif action=='get_profile':
                uid=params.get('user_id','')
                r=requests.get(f'{self.BASE_URL}/profile/{uid}',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
