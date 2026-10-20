"""JWT Integration"""
import jwt,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.secret=c.get('secret','')
        self.algorithm=c.get('algorithm','HS256')
    def validate_credentials(self)->bool:
        return bool(self.secret)
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='sign':
                py=params.get('payload',{})
                exp=params.get('expiration',None)
                if exp:py['exp']=exp
                tk=jwt.encode(py,self.secret,algorithm=self.algorithm)
                return {'token':tk}
            elif action=='decode':
                tk=params.get('token','')
                d=jwt.decode(tk,self.secret,algorithms=[self.algorithm])
                return {'payload':d}
            elif action=='verify':
                tk=params.get('token','')
                try:
                    jwt.decode(tk,self.secret,algorithms=[self.algorithm])
                    return {'valid':True}
                except:return {'valid':False}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
