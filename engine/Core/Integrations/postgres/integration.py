"""PostgreSQL Integration"""
import psycopg2,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.host=c.get('host','localhost')
        self.port=c.get('port',5432)
        self.user=c.get('user','postgres')
        self.password=c.get('password','')
        self.database=c.get('database','')
    def validate_credentials(self)->bool:
        try:
            conn=psycopg2.connect(host=self.host,port=self.port,user=self.user,password=self.password,database=self.database)
            conn.close()
            return True
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            conn=psycopg2.connect(host=self.host,port=self.port,user=self.user,password=self.password,database=self.database)
            cur=conn.cursor()
            if action=='query':
                cur.execute(params.get('query',''))
                return {'rows':cur.fetchall(),'columns':[d[0] for d in cur.description] if cur.description else []}
            elif action=='insert':
                cur.execute(params.get('query',''))
                conn.commit()
                return {'rows_affected':cur.rowcount}
            elif action=='update':
                cur.execute(params.get('query',''))
                conn.commit()
                return {'rows_affected':cur.rowcount}
            elif action=='delete':
                cur.execute(params.get('query',''))
                conn.commit()
                return {'rows_affected':cur.rowcount}
            elif action=='list_tables':
                cur.execute("SELECT table_name FROM information_schema.tables WHERE table_schema='public'")
                return {'tables':[row[0] for row in cur.fetchall()]}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
        finally:conn.close()
