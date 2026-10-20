"""Microsoft SQL Integration"""
import pyodbc,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.server=c.get('server','localhost')
        self.database=c.get('database','')
        self.user=c.get('user','sa')
        self.password=c.get('password','')
    def validate_credentials(self)->bool:
        try:
            cs=f'Driver={{ODBC Driver 17 for SQL Server}};Server={self.server};Database={self.database};UID={self.user};PWD={self.password}'
            cn=pyodbc.connect(cs,timeout=self.timeout)
            cn.close()
            return True
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            cs=f'Driver={{ODBC Driver 17 for SQL Server}};Server={self.server};Database={self.database};UID={self.user};PWD={self.password}'
            cn=pyodbc.connect(cs,timeout=self.timeout)
            c=cn.cursor()
            if action=='execute':
                q=params.get('query','')
                c.execute(q)
                cn.commit()
                return {'affected_rows':c.rowcount}
            elif action=='select':
                q=params.get('query','')
                c.execute(q)
                return {'rows':[dict(x)for x in c.fetchall()]}
            elif action=='insert':
                t=params.get('table','')
                d=params.get('data',{})
                k=','.join(d.keys())
                v=','.join(['?']*len(d))
                c.execute(f'INSERT INTO {t}({k})VALUES({v})',list(d.values()))
                cn.commit()
                return {'id':c.lastrowid}
            elif action=='update':
                t=params.get('table','')
                d=params.get('data',{})
                w=params.get('where','')
                s=','.join([f'{k}=?'for k in d.keys()])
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
