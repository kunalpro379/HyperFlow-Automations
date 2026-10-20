"""
Calendly Integration
Handles scheduling, events, and availability management
"""

from typing import Dict, Any, Optional
import requests
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase


class Integration(IntegrationBase):
    """Calendly Integration Implementation"""
    
    BASE_URL = 'https://api.calendly.com'
    
    def __init__(self, credentials: Dict[str, Any]):
        super().__init__(credentials)
        self.access_token = credentials.get('access_token', '')
        self.headers = {
            'Authorization': f'Bearer {self.access_token}',
            'Content-Type': 'application/json'
        }
    
    def validate_credentials(self) -> bool:
        """Validate Calendly credentials"""
        try:
            response = requests.get(
                f'{self.BASE_URL}/users/me',
                headers=self.headers,
                timeout=self.timeout
            )
            return response.status_code == 200
        except Exception:
            return False
    
    def execute(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Execute Calendly actions"""
        resource = params.get('resource', '').lower()
        action = action.lower()
        
        try:
            if resource == 'event_type':
                return self._handle_event_type(action, params)
            elif resource == 'event':
                return self._handle_event(action, params)
            elif resource == 'availability':
                return self._handle_availability(action, params)
            else:
                return {'error': f'Unknown resource: {resource}'}
        except Exception as e:
            return {'error': str(e)}
    
    def _make_request(self, method: str, endpoint: str, data: Optional[Dict] = None) -> Dict[str, Any]:
        """Make HTTP request to Calendly API"""
        url = f'{self.BASE_URL}{endpoint}'
        
        if method.upper() == 'GET':
            response = requests.get(url, headers=self.headers, timeout=self.timeout)
        elif method.upper() == 'POST':
            response = requests.post(url, json=data, headers=self.headers, timeout=self.timeout)
        elif method.upper() == 'PATCH':
            response = requests.patch(url, json=data, headers=self.headers, timeout=self.timeout)
        elif method.upper() == 'DELETE':
            response = requests.delete(url, headers=self.headers, timeout=self.timeout)
        else:
            raise ValueError(f'Unsupported HTTP method: {method}')
        
        response.raise_for_status()
        try:
            return response.json() if response.text else {}
        except:
            return {'raw': response.text}
    
    def _handle_event_type(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle Event Type operations: list, get, create, update, delete"""
        if action == 'list':
            response = self._make_request('GET', '/event_types')
            return {'event_types': response.get('collection', []), 'count': len(response.get('collection', []))}
        
        elif action == 'get':
            event_type_id = params.get('event_type_id', '')
            return self._make_request('GET', f'/event_types/{event_type_id}')
        
        elif action == 'create':
            body = {
                'name': params.get('name', ''),
                'slug': params.get('slug', ''),
                'duration': params.get('duration', 30),
                'description': params.get('description', '')
            }
            return self._make_request('POST', '/event_types', body)
        
        elif action == 'update':
            event_type_id = params.get('event_type_id', '')
            body = {
                'name': params.get('name'),
                'description': params.get('description')
            }
            return self._make_request('PATCH', f'/event_types/{event_type_id}', body)
        
        elif action == 'delete':
            event_type_id = params.get('event_type_id', '')
            self._make_request('DELETE', f'/event_types/{event_type_id}')
            return {'deleted': True}
        
        return {'error': f'Unknown action: {action}'}
    
    def _handle_event(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle Event operations: list, get, cancel"""
        if action == 'list':
            user_id = params.get('user_id', '')
            response = self._make_request('GET', f'/users/{user_id}/events')
            return {'events': response.get('collection', []), 'count': len(response.get('collection', []))}
        
        elif action == 'get':
            event_id = params.get('event_id', '')
            return self._make_request('GET', f'/events/{event_id}')
        
        elif action == 'cancel':
            event_id = params.get('event_id', '')
            body = {
                'reason': params.get('reason', '')
            }
            return self._make_request('POST', f'/events/{event_id}/cancellation', body)
        
        return {'error': f'Unknown action: {action}'}
    
    def _handle_availability(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle Availability operations: get, update"""
        event_type_id = params.get('event_type_id', '')
        
        if action == 'get':
            response = self._make_request('GET', f'/event_types/{event_type_id}/availability')
            return response
        
        elif action == 'update':
            body = {
                'availability': params.get('availability', [])
            }
            return self._make_request('PATCH', f'/event_types/{event_type_id}/availability', body)
        
        return {'error': f'Unknown action: {action}'}
