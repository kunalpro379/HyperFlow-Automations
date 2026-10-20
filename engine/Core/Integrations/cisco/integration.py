"""
Cisco Integration
Handles Cisco Webex meetings, messages, and room operations
"""

from typing import Dict, Any, Optional
import requests
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase


class Integration(IntegrationBase):
    """Cisco Webex Integration Implementation"""
    
    BASE_URL = 'https://webexapis.com/v1'
    
    def __init__(self, credentials: Dict[str, Any]):
        super().__init__(credentials)
        self.access_token = credentials.get('access_token', '')
        self.headers = {
            'Authorization': f'Bearer {self.access_token}',
            'Content-Type': 'application/json'
        }
    
    def validate_credentials(self) -> bool:
        """Validate Cisco Webex credentials"""
        try:
            response = requests.get(
                f'{self.BASE_URL}/people/me',
                headers=self.headers,
                timeout=self.timeout
            )
            return response.status_code == 200
        except Exception:
            return False
    
    def execute(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Execute Cisco actions"""
        resource = params.get('resource', '').lower()
        action = action.lower()
        
        try:
            if resource == 'meeting':
                return self._handle_meeting(action, params)
            elif resource == 'message':
                return self._handle_message(action, params)
            elif resource == 'room':
                return self._handle_room(action, params)
            else:
                return {'error': f'Unknown resource: {resource}'}
        except Exception as e:
            return {'error': str(e)}
    
    def _make_request(self, method: str, endpoint: str, data: Optional[Dict] = None) -> Dict[str, Any]:
        """Make HTTP request to Cisco API"""
        url = f'{self.BASE_URL}{endpoint}'
        
        if method.upper() == 'GET':
            response = requests.get(url, headers=self.headers, timeout=self.timeout)
        elif method.upper() == 'POST':
            response = requests.post(url, json=data, headers=self.headers, timeout=self.timeout)
        elif method.upper() == 'PUT':
            response = requests.put(url, json=data, headers=self.headers, timeout=self.timeout)
        elif method.upper() == 'DELETE':
            response = requests.delete(url, headers=self.headers, timeout=self.timeout)
        else:
            raise ValueError(f'Unsupported HTTP method: {method}')
        
        response.raise_for_status()
        try:
            return response.json() if response.text else {}
        except:
            return {'raw': response.text}
    
    def _handle_meeting(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle Meeting operations"""
        if action == 'create':
            body = {
                'title': params.get('title', ''),
                'start': params.get('start', ''),
                'end': params.get('end', ''),
                'invitees': params.get('invitees', [])
            }
            return self._make_request('POST', '/meetings', body)
        
        elif action == 'get':
            meeting_id = params.get('meeting_id', '')
            return self._make_request('GET', f'/meetings/{meeting_id}')
        
        elif action == 'list':
            response = self._make_request('GET', '/meetings')
            return {'meetings': response.get('items', []), 'count': len(response.get('items', []))}
        
        elif action == 'update':
            meeting_id = params.get('meeting_id', '')
            body = {
                'title': params.get('title', ''),
                'start': params.get('start', ''),
                'end': params.get('end', '')
            }
            return self._make_request('PUT', f'/meetings/{meeting_id}', body)
        
        elif action == 'delete':
            meeting_id = params.get('meeting_id', '')
            self._make_request('DELETE', f'/meetings/{meeting_id}')
            return {'deleted': True}
        
        return {'error': f'Unknown action: {action}'}
    
    def _handle_message(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle Message operations"""
        if action == 'send':
            body = {
                'roomId': params.get('room_id', ''),
                'text': params.get('text', '')
            }
            return self._make_request('POST', '/messages', body)
        
        elif action == 'get':
            message_id = params.get('message_id', '')
            return self._make_request('GET', f'/messages/{message_id}')
        
        elif action == 'list':
            room_id = params.get('room_id', '')
            response = self._make_request('GET', f'/messages?roomId={room_id}')
            return {'messages': response.get('items', []), 'count': len(response.get('items', []))}
        
        elif action == 'delete':
            message_id = params.get('message_id', '')
            self._make_request('DELETE', f'/messages/{message_id}')
            return {'deleted': True}
        
        return {'error': f'Unknown action: {action}'}
    
    def _handle_room(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle Room operations"""
        if action == 'create':
            body = {
                'title': params.get('title', ''),
                'roomType': params.get('room_type', 'group')
            }
            return self._make_request('POST', '/rooms', body)
        
        elif action == 'get':
            room_id = params.get('room_id', '')
            return self._make_request('GET', f'/rooms/{room_id}')
        
        elif action == 'list':
            response = self._make_request('GET', '/rooms')
            return {'rooms': response.get('items', []), 'count': len(response.get('items', []))}
        
        elif action == 'update':
            room_id = params.get('room_id', '')
            body = {'title': params.get('title', '')}
            return self._make_request('PUT', f'/rooms/{room_id}', body)
        
        elif action == 'delete':
            room_id = params.get('room_id', '')
            self._make_request('DELETE', f'/rooms/{room_id}')
            return {'deleted': True}
        
        return {'error': f'Unknown action: {action}'}
