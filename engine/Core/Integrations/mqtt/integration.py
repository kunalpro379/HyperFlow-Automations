"""MQTT Integration"""
import paho.mqtt.client as mqtt,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.broker=c.get('broker','localhost')
        self.port=c.get('port',1883)
        self.username=c.get('username','')
        self.password=c.get('password','')
        self.client=None
    def validate_credentials(self)->bool:
        try:
            cl=mqtt.Client()
            if self.username:cl.username_pw_set(self.username,self.password)
            cl.connect(self.broker,self.port,keepalive=self.timeout)
            cl.disconnect()
            return True
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            cl=mqtt.Client()
            if self.username:cl.username_pw_set(self.username,self.password)
            cl.connect(self.broker,self.port,keepalive=self.timeout)
            if action=='publish':
                t=params.get('topic','')
                m=params.get('message','')
                q=params.get('qos',0)
                r=params.get('retain',False)
                cl.publish(t,m,qos=q,retain=r)
                cl.disconnect()
                return {'published':True,'topic':t}
            elif action=='subscribe':
                t=params.get('topic','')
                msg=[]
                def on_msg(c,u,m):msg.append({'topic':m.topic,'payload':m.payload.decode()})
                cl.on_message=on_msg
                cl.subscribe(t)
                cl.loop_start()
                cl.loop_stop()
                cl.disconnect()
                return {'messages':msg}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
