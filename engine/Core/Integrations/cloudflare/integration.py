"""Cloudflare Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.cloudflare.com/client/v4'
    def __init__(self,c):
        super().__init__(c)
        self.token=c.get('token','')
        self.zone_id=c.get('zone_id','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.token}'}
            r=requests.get(f'{self.BASE_URL}/zones',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.token}','Content-Type':'application/json'}
            if action=='list_zones':
                r=requests.get(f'{self.BASE_URL}/zones',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='purge_cache':
                d={'purge_everything':True}
                r=requests.post(f'{self.BASE_URL}/zones/{self.zone_id}/purge_cache',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_dns_records':
                r=requests.get(f'{self.BASE_URL}/zones/{self.zone_id}/dns_records',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_dns_record':
                d={'type':params.get('type','A'),'name':params.get('name',''),'content':params.get('content','')}
                r=requests.post(f'{self.BASE_URL}/zones/{self.zone_id}/dns_records',json=d,headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
