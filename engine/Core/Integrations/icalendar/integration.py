"""ICalendar Integration"""
import sys,os
from icalendar import Calendar,Event
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
from datetime import datetime
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
    def validate_credentials(self)->bool:
        return True
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='create_event':
                t=params.get('title','')
                st=params.get('start_time','')
                et=params.get('end_time','')
                loc=params.get('location','')
                cal=Calendar()
                cal.add('prodid','-//N8N//Calendar//EN')
                cal.add('version','2.0')
                ev=Event()
                ev.add('summary',t)
                ev.add('dtstart',datetime.fromisoformat(st))
                ev.add('dtend',datetime.fromisoformat(et))
                if loc:ev.add('location',loc)
                ev.add('dtstamp',datetime.now())
                cal.add_component(ev)
                return {'ical':cal.to_ical().decode()}
            elif action=='parse_ical':
                ic=params.get('ical_data','')
                cal=Calendar.from_ical(ic)
                ev=[]
                for c in cal.walk('VEVENT'):
                    ev.append({'summary':str(c.get('summary')),'dtstart':str(c.get('dtstart'))})
                return {'events':ev}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
