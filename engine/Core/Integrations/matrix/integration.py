"""Matrix Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.homeserver=c.get('homeserver','https://matrix.org')
        self.user_id=c.get('user_id','')
        self.access_token=c.get('access_token','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.access_token}'}
            r=requests.get(f'{self.homeserver}/_matrix/client/r0/account/whoami',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.access_token}','Content-Type':'application/json'}
            if action=='send_message':
                rid=params.get('room_id','')
                m=params.get('message','')
                d={'msgtype':'m.text','body':m}
                r=requests.post(f'{self.homeserver}/_matrix/client/r0/rooms/{rid}/send/m.room.message',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='join_room':
                rid=params.get('room_id','')
                r=requests.post(f'{self.homeserver}/_matrix/client/r0/join/{rid}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='leave_room':
                rid=params.get('room_id','')
                r=requests.post(f'{self.homeserver}/_matrix/client/r0/rooms/{rid}/leave',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_room':
                nm=params.get('name','')
                d={'room_alias_name':nm}
                r=requests.post(f'{self.homeserver}/_matrix/client/r0/createRoom',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='invite_user':
                rid=params.get('room_id','')
                uid=params.get('user_id','')
                d={'user_id':uid}
                r=requests.post(f'{self.homeserver}/_matrix/client/r0/rooms/{rid}/invite',json=d,headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
