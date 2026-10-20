"""HTML Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
try:from bs4 import BeautifulSoup
except:BeautifulSoup=None
class Integration(IntegrationBase):
    def validate_credentials(self)->bool:
        return BeautifulSoup is not None
    def execute(self,action:str,params:dict)->dict:
        try:
            if not BeautifulSoup:return {'error':'BeautifulSoup not installed'}
            if action=='parse_html':
                html=params.get('html','')
                sel=params.get('selector','')
                s=BeautifulSoup(html,'html.parser')
                if sel:els=s.select(sel)
                else:els=[s]
                return {'elements':[str(e) for e in els],'count':len(els)}
            elif action=='extract_text':
                html=params.get('html','')
                s=BeautifulSoup(html,'html.parser')
                return {'text':s.get_text(),'clean':s.get_text(strip=True)}
            elif action=='get_attributes':
                html=params.get('html','')
                sel=params.get('selector','')
                attr=params.get('attribute','')
                s=BeautifulSoup(html,'html.parser')
                els=s.select(sel) if sel else [s]
                return {'values':[e.get(attr) for e in els if e.get(attr)]}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
