"""Oracle Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.host=c.get('host','')
        self.port=c.get('port',1521)
        self.user=c.get('user','')
        self.password=c.get('password','')
        self.sid=c.get('sid','')
    def validate_credentials(self)->bool:
        try:
            import oracledb
            conn=oracledb.connect(user=self.user,password=self.password,dsn=f'{self.host}:{self.port}/{self.sid}')
            conn.close()
            return True
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            import oracledb
            conn=oracledb.connect(user=self.user,password=self.password,dsn=f'{self.host}:{self.port}/{self.sid}')
            cur=conn.cursor()
            if action=='query':
                cur.execute(params.get('query',''))
                return {'rows':cur.fetchall(),'columns':[d[0] for d in cur.description]}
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
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
        finally:conn.close()
