"""HttpRequest Integration"""
import requests,sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def validate_credentials(self)->bool:
        return True
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='make_request':
                u=params.get('url','')
                m=params.get('method','GET').upper()
                d=params.get('data',{})
                h=params.get('headers',{})
                if m=='GET':r=requests.get(u,headers=h,timeout=self.timeout)
                elif m=='POST':r=requests.post(u,json=d,headers=h,timeout=self.timeout)
                elif m=='PUT':r=requests.put(u,json=d,headers=h,timeout=self.timeout)
                elif m=='DELETE':r=requests.delete(u,headers=h,timeout=self.timeout)
                else:return {'error':'Invalid method'}
                return {'status':r.status_code,'data':r.json() if r.headers.get('content-type','').endswith('json') else r.text,'headers':dict(r.headers)}
            elif action=='batch_requests':
                reqs=params.get('requests',[])
                res=[]
                for req in reqs:
                    try:
                        u,m=req.get('url',''),req.get('method','GET').upper()
                        d,h=req.get('data',{}),req.get('headers',{})
                        if m=='GET':r=requests.get(u,headers=h,timeout=self.timeout)
                        else:r=requests.post(u,json=d,headers=h,timeout=self.timeout)
                        res.append({'url':u,'status':r.status_code,'data':r.json() if 'json' in r.headers.get('content-type','') else r.text})
                    except Exception as e:res.append({'error':str(e)})
                return {'results':res}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
