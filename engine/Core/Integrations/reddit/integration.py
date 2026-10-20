"""Reddit Integration"""
import praw,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.client_id=c.get('client_id','')
        self.client_secret=c.get('client_secret','')
        self.user_agent=c.get('user_agent','')
        self.reddit=praw.Reddit(client_id=self.client_id,client_secret=self.client_secret,user_agent=self.user_agent)
    def validate_credentials(self)->bool:
        try:
            list(self.reddit.front.top(limit=1))
            return True
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='search_subreddits':
                subreddit=params.get('subreddit','AskReddit')
                posts=[{'title':p.title,'score':p.score,'url':p.url} for p in self.reddit.subreddit(subreddit).top(limit=params.get('limit',10))]
                return {'posts':posts}
            elif action=='get_subreddit_info':
                subreddit=params.get('subreddit','')
                sr=self.reddit.subreddit(subreddit)
                return {'name':sr.display_name,'subscribers':sr.subscribers,'description':sr.description}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
