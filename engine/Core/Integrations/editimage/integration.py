"""EditImage Integration"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
try:from PIL import Image,ImageDraw,ImageFont
except:Image=None
class Integration(IntegrationBase):
    def validate_credentials(self)->bool:
        return Image is not None
    def execute(self,action:str,params:dict)->dict:
        try:
            if not Image:return {'error':'PIL not installed'}
            if action=='resize_image':
                p=params.get('path','')
                w=params.get('width',800)
                h=params.get('height',600)
                img=Image.open(p)
                img=img.resize((w,h))
                img.save(p)
                return {'status':'resized','width':w,'height':h}
            elif action=='crop_image':
                p=params.get('path','')
                x1=params.get('x1',0)
                y1=params.get('y1',0)
                x2=params.get('x2',100)
                y2=params.get('y2',100)
                img=Image.open(p)
                img=img.crop((x1,y1,x2,y2))
                img.save(p)
                return {'status':'cropped','box':(x1,y1,x2,y2)}
            elif action=='add_text':
                p=params.get('path','')
                txt=params.get('text','')
                x=params.get('x',10)
                y=params.get('y',10)
                img=Image.open(p)
                d=ImageDraw.Draw(img)
                d.text((x,y),txt,fill=(0,0,0))
                img.save(p)
                return {'status':'text_added','text':txt}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
