"""SSH Integration"""
import sys,os,paramiko
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.host=c.get('host','')
        self.port=c.get('port',22)
        self.user=c.get('user','')
        self.password=c.get('password','')
        self.key_file=c.get('key_file','')
    def validate_credentials(self)->bool:
        try:
            ssh=paramiko.SSHClient()
            ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
            if self.key_file:
                ssh.connect(self.host,self.port,self.user,key_filename=self.key_file,timeout=self.timeout)
            else:
                ssh.connect(self.host,self.port,self.user,self.password,timeout=self.timeout)
            ssh.close()
            return True
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            ssh=paramiko.SSHClient()
            ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
            if self.key_file:
                ssh.connect(self.host,self.port,self.user,key_filename=self.key_file,timeout=self.timeout)
            else:
                ssh.connect(self.host,self.port,self.user,self.password,timeout=self.timeout)
            if action=='execute':
                stdin,stdout,stderr=ssh.exec_command(params.get('command',''))
                result={'stdout':stdout.read().decode(),'stderr':stderr.read().decode()}
            elif action=='upload':
                sftp=ssh.open_sftp()
                sftp.put(params.get('local'),params.get('remote'))
                sftp.close()
                result={'success':True}
            else:result={'error':f'Unknown:{action}'}
            ssh.close()
            return result
        except Exception as e:return {'error':str(e)}
