"""Kafka Integration"""
import sys,os
from kafka import KafkaProducer,KafkaConsumer
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.bootstrap_servers=c.get('bootstrap_servers','localhost:9092').split(',')
    def validate_credentials(self)->bool:
        try:
            p=KafkaProducer(bootstrap_servers=self.bootstrap_servers,request_timeout_ms=self.timeout*1000)
            p.close()
            return True
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='send_message':
                t=params.get('topic','')
                m=params.get('message',b'')
                k=params.get('key',None)
                p=KafkaProducer(bootstrap_servers=self.bootstrap_servers,request_timeout_ms=self.timeout*1000)
                if isinstance(m,str):m=m.encode()
                if k and isinstance(k,str):k=k.encode()
                r=p.send(t,value=m,key=k)
                p.flush()
                p.close()
                return {'sent':True,'topic':t}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
