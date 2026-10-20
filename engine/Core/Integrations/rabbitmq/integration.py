"""RabbitMQ Integration"""
import pika,sys,os,json
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.host=c.get('host','localhost')
        self.port=c.get('port',5672)
        self.user=c.get('user','guest')
        self.password=c.get('password','guest')
        self.vhost=c.get('vhost','/')
    def validate_credentials(self)->bool:
        try:
            creds=pika.PlainCredentials(self.user,self.password)
            conn=pika.BlockingConnection(pika.ConnectionParameters(self.host,self.port,self.vhost,creds))
            conn.close()
            return True
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            creds=pika.PlainCredentials(self.user,self.password)
            conn=pika.BlockingConnection(pika.ConnectionParameters(self.host,self.port,self.vhost,creds))
            ch=conn.channel()
            if action=='declare_queue':
                ch.queue_declare(queue=params.get('queue',''),durable=params.get('durable',False))
                return {'queue':params.get('queue','')}
            elif action=='publish':
                ch.basic_publish(exchange='',routing_key=params.get('queue',''),body=json.dumps(params.get('message',{})))
                return {'published':True}
            elif action=='consume':
                method,props,body=ch.basic_get(queue=params.get('queue',''))
                return {'message':json.loads(body) if body else None}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
        finally:conn.close()
