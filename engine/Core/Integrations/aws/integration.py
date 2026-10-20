"""AWS Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
try:import boto3
except:boto3=None
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.key=c.get('access_key','')
        self.secret=c.get('secret_key','')
        self.region=c.get('region','us-east-1')
    def validate_credentials(self)->bool:
        if not boto3:return False
        try:
            c=boto3.client('s3',region_name=self.region,aws_access_key_id=self.key,aws_secret_access_key=self.secret)
            c.head_bucket(Bucket='test')
            return True
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if not boto3:return {'error':'boto3 not installed'}
            if action=='list_buckets':
                c=boto3.client('s3',region_name=self.region,aws_access_key_id=self.key,aws_secret_access_key=self.secret)
                r=c.list_buckets()
                return {'buckets':[b['Name'] for b in r.get('Buckets',[])]}
            elif action=='upload_file':
                bn=params.get('bucket','')
                kn=params.get('key','')
                bp=params.get('body','')
                c=boto3.client('s3',region_name=self.region,aws_access_key_id=self.key,aws_secret_access_key=self.secret)
                c.put_object(Bucket=bn,Key=kn,Body=bp)
                return {'status':'uploaded','bucket':bn,'key':kn}
            elif action=='list_objects':
                bn=params.get('bucket','')
                c=boto3.client('s3',region_name=self.region,aws_access_key_id=self.key,aws_secret_access_key=self.secret)
                r=c.list_objects_v2(Bucket=bn)
                return {'objects':[o['Key'] for o in r.get('Contents',[])]}
            elif action=='invoke_lambda':
                fn=params.get('function_name','')
                py=params.get('payload',{})
                c=boto3.client('lambda',region_name=self.region,aws_access_key_id=self.key,aws_secret_access_key=self.secret)
                r=c.invoke(FunctionName=fn,Payload=str(py))
                return r
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
