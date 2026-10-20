"""Markdown Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def __init__(self,c):
        super().__init__(c)
    def validate_credentials(self)->bool:
        return True
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='md_to_html':
                md=params.get('markdown','')
                h=md.replace('# ','<h1>').replace('\n','</h1>\n')
                h=h.replace('## ','<h2>').replace('\n','</h2>\n')
                h=h.replace('**','<b>').replace('**','</b>')
                h=h.replace('*','<i>').replace('*','</i>')
                h=h.replace('```','<code>').replace('```','</code>')
                return {'html':h}
            elif action=='html_to_md':
                ht=params.get('html','')
                md=ht.replace('<h1>','# ').replace('</h1>','\n')
                md=md.replace('<h2>','## ').replace('</h2>','\n')
                md=md.replace('<b>','**').replace('</b>','**')
                md=md.replace('<i>','*').replace('</i>','*')
                md=md.replace('<code>','```').replace('</code>','```')
                return {'markdown':md}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
