"""AWS S3 Integration"""
import boto3,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.region=c.get('region','us-east-1')
        self.access_key=c.get('access_key','')
        self.secret_key=c.get('secret_key','')
        self.s3=boto3.client('s3',region_name=self.region,aws_access_key_id=self.access_key,aws_secret_access_key=self.secret_key)
    def validate_credentials(self)->bool:
        try:
            self.s3.list_buckets()
            return True
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='list_buckets':
                return {'buckets':[b['Name'] for b in self.s3.list_buckets()['Buckets']]}
            elif action=='list_objects':
                return self.s3.list_objects_v2(Bucket=params.get('bucket',''),MaxKeys=params.get('limit',100))
            elif action=='get_object':
                return self.s3.get_object(Bucket=params.get('bucket',''),Key=params.get('key',''))
            elif action=='put_object':
                return self.s3.put_object(Bucket=params.get('bucket',''),Key=params.get('key',''),Body=params.get('body',''))
            elif action=='delete_object':
                self.s3.delete_object(Bucket=params.get('bucket',''),Key=params.get('key',''))
                return {'deleted':True}
            elif action=='create_bucket':
                return self.s3.create_bucket(Bucket=params.get('bucket',''))
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
