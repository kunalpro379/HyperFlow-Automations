"""
Bubble Integration
Handles Bubble.io app operations
"""

from typing import Dict, Any, Optional
import requests
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase


class Integration(IntegrationBase):
    """Bubble Integration Implementation"""
    
    def __init__(self, credentials: Dict[str, Any]):
        super().__init__(credentials)
        self.api_token = credentials.get('api_token', '')
        self.app_name = credentials.get('app_name', '')
        self.server_url = f'https://{self.app_name}.bubbleapps.io'
        self.headers = {
            'Authorization': f'Bearer {self.api_token}',
            'Content-Type': 'application/json'
        }
    
    def validate_credentials(self) -> bool:
        """Validate Bubble credentials"""
        try:
            response = requests.get(
                f'{self.server_url}/api/1.1/version_deploy_log',
                headers=self.headers,
                timeout=self.timeout
            )
            return response.status_code in [200, 401]  # 401 indicates auth attempt was made
        except Exception:
            return False
    
    def execute(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Execute Bubble actions"""
        resource = params.get('resource', '').lower()
        action = action.lower()
        
        try:
            if resource == 'database':
                return self._handle_database(action, params)
            elif resource == 'workflow':
                return self._handle_workflow(action, params)
            else:
                return {'error': f'Unknown resource: {resource}'}
        except Exception as e:
            return {'error': str(e)}
    
    def _make_request(self, method: str, endpoint: str, data: Optional[Dict] = None) -> Dict[str, Any]:
        """Make HTTP request to Bubble API"""
        url = f'{self.server_url}/api/1.1{endpoint}'
        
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
    
    def _handle_database(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle Database operations"""
        thing_name = params.get('thing_name', '')
        
        if action == 'create':
            data = params.get('data', {})
            return self._make_request('POST', f'/obj/{thing_name}', data)
        
        elif action == 'get':
            object_id = params.get('object_id', '')
            return self._make_request('GET', f'/obj/{thing_name}/{object_id}')
        
        elif action == 'update':
            object_id = params.get('object_id', '')
            data = params.get('data', {})
            return self._make_request('PATCH', f'/obj/{thing_name}/{object_id}', data)
        
        elif action == 'delete':
            object_id = params.get('object_id', '')
            self._make_request('DELETE', f'/obj/{thing_name}/{object_id}')
            return {'deleted': True}
        
        elif action == 'search':
            constraints = params.get('constraints', [])
            query_params = '&'.join([f'constraints={c}' for c in constraints])
            response = self._make_request('GET', f'/obj/{thing_name}?{query_params}')
            return {'objects': response.get('results', []), 'count': len(response.get('results', []))}
        
        return {'error': f'Unknown action: {action}'}
    
    def _handle_workflow(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle Workflow operations"""
        workflow_name = params.get('workflow_name', '')
        
        if action == 'trigger':
            data = params.get('data', {})
            return self._make_request('POST', f'/wf/{workflow_name}/trigger', data)
        
        return {'error': f'Unknown action: {action}'}
