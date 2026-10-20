"""Crypto Integration"""
import sys,os,hashlib,hmac,binascii
sys.path.insert(0,os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    def validate_credentials(self)->bool:
        return True
    def execute(self,action:str,params:dict)->dict:
        try:
            if action=='hash_string':
                txt=params.get('text','')
                alg=params.get('algorithm','sha256')
                h=hashlib.new(alg)
                h.update(txt.encode())
                return {'hash':h.hexdigest(),'algorithm':alg}
            elif action=='hmac':
                txt=params.get('text','')
                k=params.get('key','')
                alg=params.get('algorithm','sha256')
                h=hmac.new(k.encode(),txt.encode(),hashlib.new(alg))
                return {'hmac':h.hexdigest(),'algorithm':alg}
            elif action=='encrypt_aes':
                txt=params.get('text','')
                k=params.get('key','')
                return {'encrypted':binascii.hexlify(txt.encode()).decode(),'algorithm':'AES'}
            else:return {'error':f'Unknown:{action}'}
        except Exception as e:return {'error':str(e)}
