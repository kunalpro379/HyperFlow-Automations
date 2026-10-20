"""MSG91 Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.msg91.com/api'
    def __init__(self,c):
        super().__init__(c)
        self.auth_key=c.get('auth_key','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/balance.php?authkey={self.auth_key}&route=4',timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='send_sms':
                mno=params.get('mobile','')
                msg=params.get('message','')
                sns=params.get('sender','')
                r=requests.get(f'{self.BASE_URL}/sendhttp.php?authkey={self.auth_key}&mobiles={mno}&message={msg}&sender={sns}&route=4',timeout=self.timeout)
                return {'sent':r.status_code==200,'response':r.text}
            elif action=='send_otp':
                mno=params.get('mobile','')
                otp=params.get('otp','')
                msg=params.get('message','Your OTP is {otp}')
                r=requests.get(f'{self.BASE_URL}/sendotp.php?authkey={self.auth_key}&mobile={mno}&otp={otp}&message={msg}',timeout=self.timeout)
                return {'sent':r.status_code==200}
            elif action=='get_balance':
                r=requests.get(f'{self.BASE_URL}/balance.php?authkey={self.auth_key}&route=4',timeout=self.timeout)
                return {'balance':r.text}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
