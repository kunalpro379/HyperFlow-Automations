"""Jira Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.domain=c.get('domain','')
        self.email=c.get('email','')
        self.api_token=c.get('api_token','')
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'https://{self.domain}/rest/api/3/myself',auth=(self.email,self.api_token),timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Content-Type':'application/json'}
            if action=='create_issue':
                pj=params.get('project_key','')
                s=params.get('summary','')
                it=params.get('issue_type','Task')
                d={'fields':{'project':{'key':pj},'summary':s,'issuetype':{'name':it}}}
                r=requests.post(f'https://{self.domain}/rest/api/3/issue',json=d,auth=(self.email,self.api_token),headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_issue':
                ik=params.get('issue_key','')
                r=requests.get(f'https://{self.domain}/rest/api/3/issue/{ik}',auth=(self.email,self.api_token),timeout=self.timeout)
                return r.json()
            elif action=='update_issue':
                ik=params.get('issue_key','')
                upd=params.get('update',{})
                r=requests.put(f'https://{self.domain}/rest/api/3/issue/{ik}',json=upd,auth=(self.email,self.api_token),headers=h,timeout=self.timeout)
                return {'updated':r.status_code==204}
            elif action=='search_issues':
                jql=params.get('jql','')
                r=requests.get(f'https://{self.domain}/rest/api/3/search?jql={jql}',auth=(self.email,self.api_token),timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
