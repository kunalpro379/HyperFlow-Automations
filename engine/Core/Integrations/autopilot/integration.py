"""
Autopilot Integration
Handles contact, contact journey, contact list, and list operations
"""

from typing import Dict, Any, List, Optional
import requests
from datetime import datetime
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase


class Integration(IntegrationBase):
    """Autopilot Integration Implementation"""
    
    BASE_URL = 'https://api2.autopilotapp.com'
    API_VERSION = 'v1'
    
    def __init__(self, credentials: Dict[str, Any]):
        super().__init__(credentials)
        self.api_key = credentials.get('api_key', '')
        self.base_url = f'{self.BASE_URL}/{self.API_VERSION}'
        self.headers = {
            'Content-Type': 'application/json',
            'autopilot_api_key': self.api_key
        }
    
    def validate_credentials(self) -> bool:
        """Validate API key by making a test request"""
        try:
            response = requests.get(
                f'{self.base_url}/contacts/custom_fields',
                headers=self.headers,
                timeout=self.timeout
            )
            return response.status_code == 200
        except Exception:
            return False
    
    def execute(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Execute Autopilot actions"""
        actions = {
            'contact': self._handle_contact,
            'contact_journey': self._handle_contact_journey,
            'contact_list': self._handle_contact_list,
            'list': self._handle_list,
        }
        
        resource = params.get('resource', '').lower()
        handler = actions.get(resource)
        
        if not handler:
            return {'error': f'Unknown resource: {resource}'}
        
        try:
            return handler(action, params)
        except Exception as e:
            return {'error': str(e), 'resource': resource, 'action': action}
    
    def _make_request(self, method: str, endpoint: str, data: Optional[Dict] = None) -> Dict[str, Any]:
        """Make HTTP request to Autopilot API"""
        url = f'{self.base_url}{endpoint}'
        
        if method.upper() == 'GET':
            response = requests.get(url, headers=self.headers, timeout=self.timeout)
        elif method.upper() == 'POST':
            response = requests.post(url, json=data, headers=self.headers, timeout=self.timeout)
        elif method.upper() == 'DELETE':
            response = requests.delete(url, headers=self.headers, timeout=self.timeout)
        elif method.upper() == 'PUT':
            response = requests.put(url, json=data, headers=self.headers, timeout=self.timeout)
        else:
            raise ValueError(f'Unsupported HTTP method: {method}')
        
        response.raise_for_status()
        try:
            return response.json() if response.text else {}
        except:
            return {'raw': response.text}
    
    def _handle_contact(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle Contact operations: upsert, delete, get, getAll"""
        action = action.lower()
        
        if action == 'upsert':
            email = params.get('email', '')
            additional_fields = params.get('additional_fields', {})
            
            body = {'Email': email}
            body.update(additional_fields)
            
            # Handle custom fields
            if 'custom_fields' in params:
                custom_fields = params['custom_fields']
                body['custom'] = {}
                for cf in custom_fields:
                    name = cf.get('key', '').replace(' ', '--')
                    field_type = cf.get('type', '')
                    body['custom'][f'{field_type}--{name}'] = cf.get('value')
            
            # Handle special fields
            if 'autopilot_list' in params:
                body['_autopilot_list'] = params['autopilot_list']
            if 'autopilot_session_id' in params:
                body['_autopilot_session_id'] = params['autopilot_session_id']
            if 'new_email' in params:
                body['_NewEmail'] = params['new_email']
            
            return self._make_request('POST', '/contact', {'contact': body})
        
        elif action == 'delete':
            contact_id = params.get('contact_id', '')
            self._make_request('DELETE', f'/contact/{contact_id}')
            return {'success': True}
        
        elif action == 'get':
            contact_id = params.get('contact_id', '')
            return self._make_request('GET', f'/contact/{contact_id}')
        
        elif action == 'getall':
            return_all = params.get('return_all', True)
            limit = params.get('limit', 50)
            
            all_contacts = []
            offset = 0
            
            while True:
                response = self._make_request('GET', f'/contacts?limit={limit}&offset={offset}')
                contacts = response.get('contacts', [])
                
                if not contacts:
                    break
                
                all_contacts.extend(contacts)
                
                if not return_all or len(contacts) < limit:
                    break
                
                offset += limit
            
            if not return_all:
                all_contacts = all_contacts[:limit]
            
            return {'contacts': all_contacts, 'count': len(all_contacts)}
        
        return {'error': f'Unknown action: {action}'}
    
    def _handle_contact_journey(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle Contact Journey operations: add"""
        action = action.lower()
        
        if action == 'add':
            trigger_id = params.get('trigger_id', '')
            contact_id = params.get('contact_id', '')
            
            self._make_request('POST', f'/trigger/{trigger_id}/contact/{contact_id}')
            return {'success': True}
        
        return {'error': f'Unknown action: {action}'}
    
    def _handle_contact_list(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle Contact List operations: add, remove, exist, getAll"""
        action = action.lower()
        list_id = params.get('list_id', '')
        contact_id = params.get('contact_id', '')
        
        if action in ['add', 'remove', 'exist']:
            endpoint = f'/list/{list_id}/contact/{contact_id}'
            
            if action == 'exist':
                try:
                    self._make_request('GET', endpoint)
                    return {'exist': True}
                except:
                    return {'exist': False}
            elif action == 'add':
                self._make_request('POST', endpoint)
                return {'success': True}
            elif action == 'remove':
                self._make_request('DELETE', endpoint)
                return {'success': True}
        
        elif action == 'getall':
            return_all = params.get('return_all', True)
            limit = params.get('limit', 50)
            
            all_contacts = []
            offset = 0
            
            while True:
                response = self._make_request('GET', f'/list/{list_id}/contacts?limit={limit}&offset={offset}')
                contacts = response.get('contacts', [])
                
                if not contacts:
                    break
                
                all_contacts.extend(contacts)
                
                if not return_all or len(contacts) < limit:
                    break
                
                offset += limit
            
            if not return_all:
                all_contacts = all_contacts[:limit]
            
            return {'contacts': all_contacts, 'count': len(all_contacts)}
        
        return {'error': f'Unknown action: {action}'}
    
    def _handle_list(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle List operations: create, getAll"""
        action = action.lower()
        
        if action == 'create':
            name = params.get('name', '')
            body = {'name': name}
            return self._make_request('POST', '/list', body)
        
        elif action == 'getall':
            return_all = params.get('return_all', True)
            limit = params.get('limit', 50)
            
            response = self._make_request('GET', '/lists')
            lists = response.get('lists', [])
            
            if not return_all:
                lists = lists[:limit]
            
            return {'lists': lists, 'count': len(lists)}
        
        return {'error': f'Unknown action: {action}'}
