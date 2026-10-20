"""NPM Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://registry.npmjs.org'
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='search':
                query=params.get('query','')
                r=requests.get(f'https://api.npms.io/v2/search?q={query}&size={params.get("limit",20)}',timeout=self.timeout)
                return r.json()
            elif action=='get_package':
                package=params.get('package','')
                r=requests.get(f'{self.BASE_URL}/{package}',timeout=self.timeout)
                return r.json()
            elif action=='get_package_version':
                package=params.get('package','')
                version=params.get('version','latest')
                r=requests.get(f'{self.BASE_URL}/{package}/{version}',timeout=self.timeout)
                return r.json()
            elif action=='list_versions':
                package=params.get('package','')
                r=requests.get(f'{self.BASE_URL}/{package}',timeout=self.timeout)
                data=r.json()
                return {'versions':list(data.get('versions',{}).keys())}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
    def validate_credentials(self)->bool:return True
