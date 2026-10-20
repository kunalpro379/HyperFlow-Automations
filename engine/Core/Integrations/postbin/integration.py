"""PostBin Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://postbin.org'
    def __init__(self,c):
        super().__init__(c)
        self.bin_id=c.get('bin_id','')
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='create_bin':
                r=requests.post(f'{self.BASE_URL}/api/bins',timeout=self.timeout)
                return r.json()
            elif action=='get_bin':
                r=requests.get(f'{self.BASE_URL}/api/bins/{self.bin_id}',timeout=self.timeout)
                return r.json()
            elif action=='list_requests':
                r=requests.get(f'{self.BASE_URL}/api/bins/{self.bin_id}/requests',timeout=self.timeout)
                return r.json()
            elif action=='get_request':
                request_id=params.get('request_id','')
                r=requests.get(f'{self.BASE_URL}/api/bins/{self.bin_id}/requests/{request_id}',timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
    def validate_credentials(self)->bool:return True
