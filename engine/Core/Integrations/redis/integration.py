"""Redis Integration"""
import redis,sys,os,json
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.host=c.get('host','localhost')
        self.port=c.get('port',6379)
        self.db=c.get('db',0)
        self.password=c.get('password',None)
        self.r=redis.Redis(host=self.host,port=self.port,db=self.db,password=self.password)
    def validate_credentials(self)->bool:
        try:
            self.r.ping()
            return True
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='set':
                self.r.set(params.get('key',''),json.dumps(params.get('value',{})),ex=params.get('ttl',None))
                return {'set':True}
            elif action=='get':
                val=self.r.get(params.get('key',''))
                return {'value':json.loads(val) if val else None}
            elif action=='delete':
                self.r.delete(params.get('key',''))
                return {'deleted':True}
            elif action=='list_keys':
                return {'keys':list(self.r.keys(params.get('pattern','*')))}
            elif action=='increment':
                return {'value':self.r.incr(params.get('key',''))}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
