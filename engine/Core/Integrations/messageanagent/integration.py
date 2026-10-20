"""MessageAnAgent Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='http://localhost:5679/api/agents'
    def __init__(self,c):
        super().__init__(c)
        self.base_url=c.get('base_url',self.BASE_URL)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.api_key}'}if self.api_key else{}
            r=requests.get(self.base_url,headers=h,timeout=self.timeout)
            return r.status_code in[200,401]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_key}','Content-Type':'application/json'}if self.api_key else{'Content-Type':'application/json'}
            if action=='send_message':
                aid=params.get('agent_id','')
                m=params.get('message','')
                c=params.get('chat_id','')
                d={'message':m}
                if c:d['chatId']=c
                r=requests.post(f'{self.base_url}/{aid}/chat',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_agents':
                r=requests.get(self.base_url,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_agent':
                aid=params.get('agent_id','')
                r=requests.get(f'{self.base_url}/{aid}',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
