"""Twilio Integration"""
from typing import Dict, Any
import requests, sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase
class Integration(IntegrationBase):
    BASE_URL = 'https://api.twilio.com/2010-04-01'
    def __init__(self, c: Dict[str, Any]):
        super().__init__(c)
        self.account_sid = c.get('account_sid', '')
        self.auth_token = c.get('auth_token', '')
        self.auth = (self.account_sid, self.auth_token)
    def validate_credentials(self) -> bool:
        try:
            r = requests.get(f'{self.BASE_URL}/Accounts/{self.account_sid}', auth=self.auth, timeout=self.timeout)
            return r.status_code == 200
        except: return False
    def execute(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        try:
            resource = params.get('resource', '').lower()
            if resource == 'sms': return self._sms(action, params)
            elif resource == 'call': return self._call(action, params)
            else: return {'error': f'Unknown: {resource}'}
        except Exception as e: return {'error': str(e)}
    def _sms(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        if action.lower() == 'send':
            r = requests.post(f'{self.BASE_URL}/Accounts/{self.account_sid}/Messages.json', 
                auth=self.auth, data={'From': params.get('from'), 'To': params.get('to'), 'Body': params.get('body')}, timeout=self.timeout)
            return r.json() if r.status_code == 201 else {'error': r.text}
        return {'error': f'Unknown: {action}'}
    def _call(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        if action.lower() == 'make':
            r = requests.post(f'{self.BASE_URL}/Accounts/{self.account_sid}/Calls.json',
                auth=self.auth, data={'From': params.get('from'), 'To': params.get('to'), 'Url': params.get('url')}, timeout=self.timeout)
            return r.json() if r.status_code == 201 else {'error': r.text}
        return {'error': f'Unknown: {action}'}
