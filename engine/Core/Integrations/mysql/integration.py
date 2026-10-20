"""MySQL Integration"""
import mysql.connector,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.host=c.get('host','localhost')
        self.port=c.get('port',3306)
        self.user=c.get('user','root')
        self.password=c.get('password','')
        self.database=c.get('database','')
    def validate_credentials(self)->bool:
        try:
            cn=mysql.connector.connect(host=self.host,port=self.port,user=self.user,password=self.password,database=self.database,connection_timeout=self.timeout)
            cn.close()
            return True
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            cn=mysql.connector.connect(host=self.host,port=self.port,user=self.user,password=self.password,database=self.database,connection_timeout=self.timeout)
            c=cn.cursor(dictionary=True)
            if action=='execute':
                c.execute(params.get('query',''))
                cn.commit()
                return {'affected_rows':c.rowcount,'last_id':c.lastrowid}
            elif action=='select':
                c.execute(params.get('query',''))
                return {'rows':c.fetchall()}
            elif action=='insert':
                t=params.get('table','')
                d=params.get('data',{})
                k=','.join(d.keys())
                v=','.join(['%s']*len(d))
                c.execute(f'INSERT INTO {t}({k})VALUES({v})',list(d.values()))
                cn.commit()
                return {'id':c.lastrowid}
            elif action=='update':
                t=params.get('table','')
                d=params.get('data',{})
                w=params.get('where','')
                s=','.join([f'{k}=%s'for k in d.keys()])
                c.execute(f'UPDATE {t}SET {s}WHERE {w}',list(d.values()))
                cn.commit()
                return {'affected':c.rowcount}
            elif action=='delete':
                t=params.get('table','')
                w=params.get('where','')
                c.execute(f'DELETE FROM {t}WHERE {w}')
                cn.commit()
                return {'deleted':c.rowcount}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
        finally:
            try:c.close();cn.close()
            except:pass
