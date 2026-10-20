"""Slack Integration"""
from typing import Dict, Any, Optional
import requests
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase

class Integration(IntegrationBase):
    BASE_URL = 'https://slack.com/api'
    
    def __init__(self, credentials: Dict[str, Any]):
        super().__init__(credentials)
        self.token = credentials.get('token', '')
        self.headers = {'Authorization': f'Bearer {self.token}', 'Content-Type': 'application/json'}
    
    def validate_credentials(self) -> bool:
        try:
            response = requests.post(f'{self.BASE_URL}/auth.test', headers=self.headers, timeout=self.timeout)
            return response.status_code == 200
        except: return False
    
    def execute(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        resource = params.get('resource', '').lower()
        try:
            if resource == 'message': return self._handle_message(action, params)
            elif resource == 'channel': return self._handle_channel(action, params)
            elif resource == 'user': return self._handle_user(action, params)
            else: return {'error': f'Unknown resource: {resource}'}
        except Exception as e: return {'error': str(e)}
    
    def _make_request(self, method: str, endpoint: str, data: Optional[Dict] = None) -> Dict[str, Any]:
        url = f'{self.BASE_URL}/{endpoint}'
        if method.upper() == 'POST': response = requests.post(url, json=data, headers=self.headers, timeout=self.timeout)
        elif method.upper() == 'GET': response = requests.get(url, headers=self.headers, timeout=self.timeout)
        else: raise ValueError(f'Unsupported: {method}')
        response.raise_for_status()
        return response.json() if response.text else {}
    
    def _handle_message(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        if action.lower() == 'send':
            body = {'channel': params.get('channel_id', ''), 'text': params.get('text', '')}
            return self._make_request('POST', 'chat.postMessage', body)
        elif action.lower() == 'list':
            return self._make_request('POST', 'conversations.history', {'channel': params.get('channel_id', '')})
        return {'error': f'Unknown action: {action}'}
    
    def _handle_channel(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        if action.lower() == 'list': return self._make_request('POST', 'conversations.list', {})
        elif action.lower() == 'get': return self._make_request('POST', 'conversations.info', {'channel': params.get('channel_id', '')})
        return {'error': f'Unknown action: {action}'}
    
    def _handle_user(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        if action.lower() == 'me': return self._make_request('POST', 'auth.test', {})
        return {'error': f'Unknown action: {action}'}
