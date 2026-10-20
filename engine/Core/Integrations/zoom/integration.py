"""Zoom Integration - Video conferencing and meetings"""
from typing import Dict, Any, Optional
import requests
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase

class Integration(IntegrationBase):
    BASE_URL = 'https://api.zoom.us/v2'
    
    def __init__(self, credentials: Dict[str, Any]):
        super().__init__(credentials)
        self.access_token = credentials.get('access_token', '')
        self.headers = {'Authorization': f'Bearer {self.access_token}', 'Content-Type': 'application/json'}
    
    def validate_credentials(self) -> bool:
        try:
            response = requests.get(f'{self.BASE_URL}/users/me', headers=self.headers, timeout=self.timeout)
            return response.status_code == 200
        except: return False
    
    def execute(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        resource = params.get('resource', '').lower()
        try:
            if resource == 'meeting': return self._handle_meeting(action, params)
            elif resource == 'webinar': return self._handle_webinar(action, params)
            elif resource == 'user': return self._handle_user(action, params)
            else: return {'error': f'Unknown resource: {resource}'}
        except Exception as e: return {'error': str(e)}
    
    def _make_request(self, method: str, endpoint: str, data: Optional[Dict] = None) -> Dict[str, Any]:
        url = f'{self.BASE_URL}{endpoint}'
        if method.upper() == 'GET': response = requests.get(url, headers=self.headers, timeout=self.timeout)
        elif method.upper() == 'POST': response = requests.post(url, json=data, headers=self.headers, timeout=self.timeout)
        elif method.upper() == 'PUT': response = requests.put(url, json=data, headers=self.headers, timeout=self.timeout)
        else: raise ValueError(f'Unsupported HTTP method: {method}')
        response.raise_for_status()
        return response.json() if response.text else {}
    
    def _handle_meeting(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        if action.lower() == 'create':
            body = {'topic': params.get('topic', ''), 'type': params.get('type', 2), 'start_time': params.get('start_time'), 'duration': params.get('duration', 30)}
            return self._make_request('POST', '/users/me/meetings', body)
        elif action.lower() == 'get':
            meeting_id = params.get('meeting_id', '')
            return self._make_request('GET', f'/meetings/{meeting_id}')
        elif action.lower() == 'list':
            return self._make_request('GET', '/users/me/meetings')
        elif action.lower() == 'delete':
            meeting_id = params.get('meeting_id', '')
            self._make_request('DELETE', f'/meetings/{meeting_id}')
            return {'deleted': True}
        return {'error': f'Unknown action: {action}'}
    
    def _handle_webinar(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        if action.lower() == 'create':
            body = {'topic': params.get('topic', ''), 'type': 5, 'start_time': params.get('start_time'), 'duration': params.get('duration', 60)}
            return self._make_request('POST', '/users/me/webinars', body)
        elif action.lower() == 'list':
            return self._make_request('GET', '/users/me/webinars')
        return {'error': f'Unknown action: {action}'}
    
    def _handle_user(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        if action.lower() == 'me': return self._make_request('GET', '/users/me')
        return {'error': f'Unknown action: {action}'}
