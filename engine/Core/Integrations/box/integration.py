"""
Box Integration
Handles file and folder management in Box cloud storage
"""

from typing import Dict, Any, Optional
import requests
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase


class Integration(IntegrationBase):
    """Box Integration Implementation"""
    
    BASE_URL = 'https://api.box.com/2.0'
    
    def __init__(self, credentials: Dict[str, Any]):
        super().__init__(credentials)
        self.access_token = credentials.get('access_token', '')
        self.headers = {
            'Authorization': f'Bearer {self.access_token}',
            'Content-Type': 'application/json'
        }
    
    def validate_credentials(self) -> bool:
        """Validate Box credentials"""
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
        """Execute Box actions"""
        resource = params.get('resource', '').lower()
        action = action.lower()
        
        try:
            if resource == 'file':
                return self._handle_file(action, params)
            elif resource == 'folder':
                return self._handle_folder(action, params)
            else:
                return {'error': f'Unknown resource: {resource}'}
        except Exception as e:
            return {'error': str(e)}
    
    def _make_request(self, method: str, endpoint: str, data: Optional[Dict] = None) -> Dict[str, Any]:
        """Make HTTP request to Box API"""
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
    
    def _handle_file(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle File operations: copy, delete, download, get, search, share, upload"""
        file_id = params.get('file_id', '')
        
        if action == 'copy':
            parent_id = params.get('parent_id', '0')
            new_name = params.get('name', '')
            body = {'parent': {'id': parent_id}}
            if new_name:
                body['name'] = new_name
            return self._make_request('POST', f'/files/{file_id}/copy', body)
        
        elif action == 'delete':
            self._make_request('DELETE', f'/files/{file_id}')
            return {'deleted': True}
        
        elif action == 'download':
            response = requests.get(f'{self.BASE_URL}/files/{file_id}/content',
                                  headers=self.headers, timeout=self.timeout)
            return {'content': response.content, 'status': response.status_code}
        
        elif action == 'get':
            return self._make_request('GET', f'/files/{file_id}')
        
        elif action == 'search':
            query = params.get('query', '')
            limit = params.get('limit', 100)
            return self._make_request('GET', f'/search?query={query}&limit={limit}')
        
        elif action == 'share':
            shared_link_type = params.get('shared_link_type', 'open')
            body = {
                'shared_link': {
                    'access': shared_link_type
                }
            }
            return self._make_request('PUT', f'/files/{file_id}', body)
        
        elif action == 'upload':
            folder_id = params.get('folder_id', '0')
            filename = params.get('filename', '')
            body = {
                'name': filename,
                'parent': {'id': folder_id}
            }
            return self._make_request('POST', '/files/content', body)
        
        return {'error': f'Unknown action: {action}'}
    
    def _handle_folder(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle Folder operations: create, get, list, delete"""
        folder_id = params.get('folder_id', '')
        
        if action == 'get':
            return self._make_request('GET', f'/folders/{folder_id}')
        
        elif action == 'create':
            parent_id = params.get('parent_id', '0')
            folder_name = params.get('folder_name', '')
            body = {
                'name': folder_name,
                'parent': {'id': parent_id}
            }
            return self._make_request('POST', '/folders', body)
        
        elif action == 'list':
            limit = params.get('limit', 100)
            response = self._make_request('GET', f'/folders/{folder_id}/items?limit={limit}')
            return {'items': response.get('entries', []), 'count': response.get('total_count', 0)}
        
        elif action == 'delete':
            recursive = params.get('recursive', False)
            url = f'/folders/{folder_id}'
            if recursive:
                url += '?recursive=true'
            self._make_request('DELETE', url)
            return {'deleted': True}
        
        return {'error': f'Unknown action: {action}'}
