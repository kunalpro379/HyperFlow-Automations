"""HackerNews Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://hacker-news.firebaseio.com/v0'
    def validate_credentials(self)->bool:
        try:
            r=requests.get(f'{self.BASE_URL}/topstories.json',timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='get_top_stories':
                n=params.get('limit',30)
                r=requests.get(f'{self.BASE_URL}/topstories.json',timeout=self.timeout)
                ids=r.json()[:n]
                st=[]
                for iid in ids:
                    sr=requests.get(f'{self.BASE_URL}/item/{iid}.json',timeout=self.timeout)
                    st.append(sr.json())
                return {'stories':st,'count':len(st)}
            elif action=='get_story':
                sid=params.get('story_id','')
                r=requests.get(f'{self.BASE_URL}/item/{sid}.json',timeout=self.timeout)
                return r.json()
            elif action=='search_stories':
                q=params.get('query','')
                r=requests.get(f'{self.BASE_URL}/topstories.json',timeout=self.timeout)
                ids=r.json()
                res=[]
                for iid in ids[:100]:
                    sr=requests.get(f'{self.BASE_URL}/item/{iid}.json',timeout=self.timeout)
                    d=sr.json()
                    if q.lower() in (d.get('title','') or '').lower():res.append(d)
                return {'results':res}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
