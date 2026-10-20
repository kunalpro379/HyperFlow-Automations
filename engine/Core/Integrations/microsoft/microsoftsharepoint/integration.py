"""Microsoft SharePoint Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://graph.microsoft.com/v1.0'
    def __init__(self,c):
        super().__init__(c)
        self.access_token=c.get('access_token','')
        self.site_id=c.get('site_id','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.access_token}'}
            r=requests.get(f'{self.BASE_URL}/sites',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.access_token}','Content-Type':'application/json'}
            if action=='list_sites':
                r=requests.get(f'{self.BASE_URL}/sites',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_lists':
                sid=params.get('site_id',self.site_id)
                r=requests.get(f'{self.BASE_URL}/sites/{sid}/lists',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='get_list_items':
                sid=params.get('site_id',self.site_id)
                lid=params.get('list_id','')
                r=requests.get(f'{self.BASE_URL}/sites/{sid}/lists/{lid}/items?expand=fields',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_list_item':
                sid=params.get('site_id',self.site_id)
                lid=params.get('list_id','')
                f=params.get('fields',{})
                d={'fields':f}
                r=requests.post(f'{self.BASE_URL}/sites/{sid}/lists/{lid}/items',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='update_list_item':
                sid=params.get('site_id',self.site_id)
                lid=params.get('list_id','')
                iid=params.get('item_id','')
                f=params.get('fields',{})
                d={'fields':f}
                r=requests.patch(f'{self.BASE_URL}/sites/{sid}/lists/{lid}/items/{iid}',json=d,headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
