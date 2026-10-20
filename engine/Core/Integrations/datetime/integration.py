"""DateTime Integration"""
import sys,os,time,datetime
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def validate_credentials(self)->bool:
        return True
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='current_time':
                fmt=params.get('format','%Y-%m-%d %H:%M:%S')
                return {'time':datetime.datetime.now().strftime(fmt),'timestamp':time.time()}
            elif action=='parse_date':
                dt=params.get('date','')
                fmt=params.get('format','%Y-%m-%d')
                try:
                    d=datetime.datetime.strptime(dt,fmt)
                    return {'parsed':True,'timestamp':d.timestamp(),'iso':d.isoformat()}
                except:return {'error':'Invalid date format'}
            elif action=='add_time':
                dt=params.get('date','')
                dy=params.get('days',0)
                hr=params.get('hours',0)
                mn=params.get('minutes',0)
                fmt=params.get('format','%Y-%m-%d')
                try:
                    d=datetime.datetime.strptime(dt,fmt)
                    d=d+datetime.timedelta(days=dy,hours=hr,minutes=mn)
                    return {'result':d.strftime(fmt)}
                except:return {'error':'Invalid operation'}
            elif action=='difference':
                d1=params.get('date1','')
                d2=params.get('date2','')
                fmt=params.get('format','%Y-%m-%d')
                try:
                    dt1=datetime.datetime.strptime(d1,fmt)
                    dt2=datetime.datetime.strptime(d2,fmt)
                    diff=dt2-dt1
                    return {'days':diff.days,'seconds':diff.total_seconds()}
                except:return {'error':'Invalid dates'}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
