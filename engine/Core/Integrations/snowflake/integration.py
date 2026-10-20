"""Snowflake Integration"""
import json,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.account=c.get('account','')
        self.user=c.get('user','')
        self.password=c.get('password','')
        self.warehouse=c.get('warehouse','')
        self.database=c.get('database','')
    def validate_credentials(self)->bool:
        try:
            import snowflake.connector
            conn=snowflake.connector.connect(account=self.account,user=self.user,password=self.password,warehouse=self.warehouse,database=self.database)
            conn.close()
            return True
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            import snowflake.connector
            conn=snowflake.connector.connect(account=self.account,user=self.user,password=self.password,warehouse=self.warehouse,database=self.database)
            cur=conn.cursor()
            if action=='query':
                cur.execute(params.get('query',''))
                return {'rows':cur.fetchall(),'columns':[d[0] for d in cur.description]}
            elif action=='insert':
                cur.execute(params.get('query',''))
                conn.commit()
                return {'rows_affected':cur.rowcount}
            elif action=='list_tables':
                cur.execute(f"SHOW TABLES IN {self.database}")
                return {'tables':[row[1] for row in cur.fetchall()]}
            else:return {'error':f'Unknown:{action}'}
            conn.close()
        except Exception as e:return {'error':str(e)}
