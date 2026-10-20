"""Microsoft Outlook Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL='https://graph.microsoft.com/v1.0'
    def __init__(self,c):
        super().__init__(c)
        self.access_token=c.get('access_token','')
    def validate_credentials(self)->bool:
        try:
            h={'Authorization':f'Bearer {self.access_token}'}
            r=requests.get(f'{self.BASE_URL}/me/mailFolders',headers=h,timeout=self.timeout)
            return r.status_code==200
        except:return False
    def execute(self,action:str,params:dict)->dict:
        try:
            h={'Authorization':f'Bearer {self.access_token}','Content-Type':'application/json'}
            if action=='send_mail':
                t=params.get('to',[])
                s=params.get('subject','')
                b=params.get('body','')
                cc=params.get('cc',[])
                d={'message':{'subject':s,'body':{'contentType':'HTML','content':b},'toRecipients':[{'emailAddress':{'address':x}}for x in t]},'saveToSentItems':'true'}
                if cc:d['message']['ccRecipients']=[{'emailAddress':{'address':x}}for x in cc]
                r=requests.post(f'{self.BASE_URL}/me/sendMail',json=d,headers=h,timeout=self.timeout)
                return {'sent':r.status_code==202}
            elif action=='get_mail':
                fid=params.get('folder_id','Inbox')
                r=requests.get(f'{self.BASE_URL}/me/mailFolders/{fid}/messages',headers=h,timeout=self.timeout)
                return r.json()
            elif action=='create_event':
                s=params.get('subject','')
                st=params.get('start_time','')
                et=params.get('end_time','')
                d={'subject':s,'start':{'dateTime':st,'timeZone':'UTC'},'end':{'dateTime':et,'timeZone':'UTC'}}
                r=requests.post(f'{self.BASE_URL}/me/events',json=d,headers=h,timeout=self.timeout)
                return r.json()
            elif action=='list_events':
                r=requests.get(f'{self.BASE_URL}/me/events',headers=h,timeout=self.timeout)
                return r.json()
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
