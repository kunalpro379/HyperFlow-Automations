"""MongoDB Integration"""
import pymongo,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.uri=c.get('uri','mongodb://localhost:27017')
        self.db_name=c.get('database','test')
    def validate_credentials(self)->bool:
        try:
            cl=pymongo.MongoClient(self.uri,serverSelectionTimeoutMS=self.timeout*1000)
            cl.admin.command('ping')
            cl.close()
            return True
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            cl=pymongo.MongoClient(self.uri,serverSelectionTimeoutMS=self.timeout*1000)
            db=cl[self.db_name]
            if action=='find':
                c=params.get('collection','')
                q=params.get('query',{})
                r=list(db[c].find(q).limit(100))
                for x in r:x.pop('_id',None)
                cl.close()
                return {'records':r}
            elif action=='find_one':
                c=params.get('collection','')
                q=params.get('query',{})
                r=db[c].find_one(q)
                if r:r.pop('_id',None)
                cl.close()
                return {'record':r}
            elif action=='insert':
                c=params.get('collection','')
                d=params.get('data',{})
                r=db[c].insert_one(d)
                cl.close()
                return {'id':str(r.inserted_id)}
            elif action=='update':
                c=params.get('collection','')
                q=params.get('query',{})
                d={'$set':params.get('data',{})}
                r=db[c].update_one(q,d)
                cl.close()
                return {'matched':r.matched_count,'modified':r.modified_count}
            elif action=='delete':
                c=params.get('collection','')
                q=params.get('query',{})
                r=db[c].delete_one(q)
                cl.close()
                return {'deleted':r.deleted_count}
            elif action=='aggregate':
                c=params.get('collection','')
                p=params.get('pipeline',[])
                r=list(db[c].aggregate(p))
                for x in r:x.pop('_id',None)
                cl.close()
                return {'results':r}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:
            try:cl.close()
            except:pass
            return {'error':str(e)}
