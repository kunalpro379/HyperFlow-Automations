"""RssFeedRead Integration"""
import feedparser,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='parse':
                url=params.get('url','')
                feed=feedparser.parse(url)
                return {'title':feed.feed.title,'entries':feed.entries[:params.get('limit',10)]}
            elif action=='get_entries':
                url=params.get('url','')
                feed=feedparser.parse(url)
                return {'entries':[{'title':e.title,'link':e.link,'published':e.get('published','')} for e in feed.entries[:params.get('limit',20)]]}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
    def validate_credentials(self)->bool:return True
