"""Microsoft Entra Integration"""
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
            r=requests.get(f'{self.BASE_URL}/users?$top=1',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.access_token}','Content-Type':'application/json'}
            if action=='list_users':
                r=requests.get(f'{self.BASE_URL}/users',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_user':
                uid=params.get('user_id','')
                r=requests.get(f'{self.BASE_URL}/users/{uid}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_user':
                up=params.get('user_principal_name','')
                d={'userPrincipalName':up,'accountEnabled':True,'mailNickname':up.split('@')[0],'displayName':params.get('display_name','')}
                r=requests.post(f'{self.BASE_URL}/users',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='update_user':
                uid=params.get('user_id','')
                d=params.get('data',{})
                r=requests.patch(f'{self.BASE_URL}/users/{uid}',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='delete_user':
                uid=params.get('user_id','')
                r=requests.delete(f'{self.BASE_URL}/users/{uid}',headers=h,timeout=self.timeout)
                return {'deleted':r.status_code==204}
            elif action=='list_groups':
                r=requests.get(f'{self.BASE_URL}/groups',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
