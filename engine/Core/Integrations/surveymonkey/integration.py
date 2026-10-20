"""SurveyMonkey Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.surveymonkey.com/v3'
    def __init__(self,c):
        super().__init__(c)
        self.token=c.get('token','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/surveys',headers={'Authorization':f'Bearer {self.token}'},timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.token}','Content-Type':'application/json'}
            if action=='list_surveys':
                r=requests.get(f'{self.BASE_URL}/surveys',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_survey':
                r=requests.get(f'{self.BASE_URL}/surveys/{params.get("survey_id")}',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_responses':
                r=requests.get(f'{self.BASE_URL}/surveys/{params.get("survey_id")}/responses',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_survey':
                r=requests.post(f'{self.BASE_URL}/surveys',json=params.get('data',{}),headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
