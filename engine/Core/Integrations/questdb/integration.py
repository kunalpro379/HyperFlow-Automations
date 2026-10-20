"""QuestDB Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.host=c.get('host','localhost')
        self.port=c.get('port',8812)
    def validate_credentials(self)->bool:
        try:
            import questdb
            conn=questdb.ingress.Sender(self.host,self.port)
            conn.close()
            return True
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            import questdb
            conn=questdb.ingress.Sender(self.host,self.port)
            if action=='insert':
                table=params.get('table','')
                row=params.get('row',{})
                conn.row(table,row)
                conn.flush()
                return {'inserted':True}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
    def validate_credentials(self)->bool:return True
