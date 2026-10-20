"""Azure Cosmos DB Integration"""
import azure.cosmos,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.uri=c.get('uri','https://localhost:8081')
        self.key=c.get('key','')
        self.database=c.get('database','')
        self.container=c.get('container','')
    def validate_credentials(self)->bool:
        try:
            cl=azure.cosmos.CosmosClient(self.uri,self.key)
            cl.get_database_client(self.database)
            return True
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            cl=azure.cosmos.CosmosClient(self.uri,self.key)
            db=cl.get_database_client(self.database)
            cnt=db.get_container_client(self.container)
            if action=='create_item':
                d=params.get('data',{})
                r=cnt.create_item(d)
                return {'id':r.get('id')}
            elif action=='read_item':
                iid=params.get('item_id','')
                pk=params.get('partition_key','')
                r=cnt.read_item(iid,pk)
                return r
            elif action=='update_item':
                iid=params.get('item_id','')
                d=params.get('data',{})
                r=cnt.upsert_item(d)
                return r
            elif action=='delete_item':
                iid=params.get('item_id','')
                pk=params.get('partition_key','')
                cnt.delete_item(iid,pk)
                return {'deleted':True}
            elif action=='query_items':
                q=params.get('query','SELECT * FROM c')
                p=params.get('parameters',[])
                r=list(cnt.query_items(q,p))
                return {'items':r}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
