"""QuickChart Integration"""
import requests,sys,os,json,base64
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://quickchart.io'
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='create_chart':
                chart_config=params.get('chart_config',{})
                r=requests.post(f'{self.BASE_URL}/chart/create',json={'chart':chart_config},timeout=self.timeout)
                return r.json()
            elif action=='get_chart_url':
                chart_config=params.get('chart_config',{})
                config_json=json.dumps(chart_config)
                config_b64=base64.b64encode(config_json.encode()).decode()
                return {'url':f'{self.BASE_URL}/chart?c={config_b64}'}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
    def validate_credentials(self)->bool:return True
