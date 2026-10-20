"""Linear Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://api.linear.app/graphql'
    def __init__(self,c):
        super().__init__(c)
        self.api_key=c.get('api_key','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.api_key}','Content-Type':'application/json'}
            q={'query':'{ viewer { id } }'}
            r=requests.post(self.BASE_URL,json=q,headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.api_key}','Content-Type':'application/json'}
            if action=='create_issue':
                t=params.get('title','')
                d=params.get('description','')
                tid=params.get('team_id','')
                q={'query':f'''mutation{{issueCreate(input:{{title:"{t}",description:"{d}",teamId:"{tid}"}}){{issue{{id,title}}}}}}'''  }
                r=requests.post(self.BASE_URL,json=q,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_issue':
                iid=params.get('issue_id','')
                q={'query':f'{{issue(id:"{iid}"){{id,title,description}}}}'}
                r=requests.post(self.BASE_URL,json=q,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_issues':
                tid=params.get('team_id','')
                q={'query':f'{{team(id:"{tid}"){{issues{{nodes{{id,title}}}}}}}}'}
                r=requests.post(self.BASE_URL,json=q,headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
