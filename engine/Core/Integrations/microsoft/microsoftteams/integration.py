"""Microsoft Teams Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://graph.microsoft.com/v1.0'
    def __init__(self,c):
        super().__init__(c)
        self.access_token=c.get('access_token','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.access_token}'}
            r=requests.get(f'{self.BASE_URL}/me/joinedTeams',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.access_token}','Content-Type':'application/json'}
            if action=='send_message':
                tid=params.get('team_id','')
                cid=params.get('channel_id','')
                m=params.get('message','')
                d={'body':{'content':m}}
                r=requests.post(f'{self.BASE_URL}/teams/{tid}/channels/{cid}/messages',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_teams':
                r=requests.get(f'{self.BASE_URL}/me/joinedTeams',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_team':
                tid=params.get('team_id','')
                r=requests.get(f'{self.BASE_URL}/teams/{tid}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_channels':
                tid=params.get('team_id','')
                r=requests.get(f'{self.BASE_URL}/teams/{tid}/channels',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_channel':
                tid=params.get('team_id','')
                cn=params.get('channel_name','')
                d={'displayName':cn,'description':''}
                r=requests.post(f'{self.BASE_URL}/teams/{tid}/channels',json=d,headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
