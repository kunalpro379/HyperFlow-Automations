"""Schedule Integration"""
import sys,os,schedule as sched,time
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.jobs={}
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='every':
                interval=params.get('interval',1)
                unit=params.get('unit','minutes')
                job_id=params.get('job_id','')
                if unit=='minutes':
                    sched.every(interval).minutes.do(lambda:None)
                elif unit=='hours':
                    sched.every(interval).hours.do(lambda:None)
                elif unit=='days':
                    sched.every(interval).days.do(lambda:None)
                self.jobs[job_id]={'interval':interval,'unit':unit}
                return {'scheduled':True,'job_id':job_id}
            elif action=='at':
                time_str=params.get('time','12:00')
                job_id=params.get('job_id','')
                sched.every().day.at(time_str).do(lambda:None)
                self.jobs[job_id]={'at':time_str}
                return {'scheduled':True,'job_id':job_id}
            elif action=='run_pending':
                sched.run_pending()
                return {'jobs_run':len(self.jobs)}
            elif action=='list':
                return {'jobs':list(self.jobs.keys()),'count':len(self.jobs)}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
    def validate_credentials(self)->bool:return True
