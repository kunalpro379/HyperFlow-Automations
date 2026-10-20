"""StickyNote Integration"""
import sys,os,json
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
        self.notes_file=c.get('notes_file','.notes.json')
        self._load_notes()
    def _load_notes(self):
        if os.path.exists(self.notes_file):
            with open(self.notes_file,'r') as f:self.notes=json.load(f)
        else:self.notes={}
    def _save_notes(self):
        with open(self.notes_file,'w') as f:json.dump(self.notes,f)
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='add':
                nid=params.get('id',str(len(self.notes)))
                self.notes[nid]={'text':params.get('text',''),'color':params.get('color','yellow')}
                self._save_notes()
                return {'id':nid}
            elif action=='list':
                return list(self.notes.values())
            elif action=='delete':
                if params.get('id') in self.notes:del self.notes[params.get('id')]
                self._save_notes()
                return {'success':True}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
    def validate_credentials(self)->bool:return True
