"""GraphQL Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.endpoint=c.get('endpoint','')
        self.headers=c.get('headers',{})
    def validate_credentials(self)->bool:
        try:
            r=requests.post(self.endpoint,json={'query':'{__typename}'},headers=self.headers,timeout=self.timeout)
            return r.status_code in[200,400]
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='execute_query':
                qry=params.get('query','')
                vars=params.get('variables',{})
                r=requests.post(self.endpoint,json={'query':qry,'variables':vars},headers=self.headers,timeout=self.timeout)
                return r.json()
            elif action=='execute_mutation':
                mut=params.get('mutation','')
                vars=params.get('variables',{})
                r=requests.post(self.endpoint,json={'query':mut,'variables':vars},headers=self.headers,timeout=self.timeout)
                return r.json()
            elif action=='introspect':
                r=requests.post(self.endpoint,json={'query':'''query{__schema{types{name}}}'''},headers=self.headers,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
