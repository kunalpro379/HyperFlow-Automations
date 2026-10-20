"""
Bitbucket Integration
Handles repositories, pull requests, and issue management
"""

from typing import Dict, Any, Optional
import requests
import base64
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase


class Integration(IntegrationBase):
    """Bitbucket Integration Implementation"""
    
    BASE_URL = 'https://api.bitbucket.org/2.0'
    
    def __init__(self, credentials: Dict[str, Any]):
        super().__init__(credentials)
        self.username = credentials.get('username', '')
        self.app_password = credentials.get('app_password', '')
        self._setup_headers()
    
    def _setup_headers(self):
        """Setup authentication headers"""
        auth_string = base64.b64encode(f'{self.username}:{self.app_password}'.encode()).decode()
        self.headers = {
            'Authorization': f'Basic {auth_string}',
            'Content-Type': 'application/json'
        }
    
    def validate_credentials(self) -> bool:
        """Validate Bitbucket credentials"""
        try:
            response = requests.get(
                f'{self.BASE_URL}/user',
                headers=self.headers,
                timeout=self.timeout
            )
            return response.status_code == 200
        except Exception:
            return False
    
    def execute(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Execute Bitbucket actions"""
        resource = params.get('resource', '').lower()
        action = action.lower()
        
        try:
            if resource == 'repository':
                return self._handle_repository(action, params)
            elif resource == 'pull_request':
                return self._handle_pull_request(action, params)
            elif resource == 'issue':
                return self._handle_issue(action, params)
            else:
                return {'error': f'Unknown resource: {resource}'}
        except Exception as e:
            return {'error': str(e)}
    
    def _make_request(self, method: str, endpoint: str, data: Optional[Dict] = None) -> Dict[str, Any]:
        """Make HTTP request to Bitbucket API"""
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
    
    def _handle_repository(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle Repository operations"""
        workspace = params.get('workspace', '')
        repo = params.get('repo', '')
        
        if action == 'get':
            return self._make_request('GET', f'/repositories/{workspace}/{repo}')
        elif action == 'list':
            return self._make_request('GET', f'/repositories/{workspace}')
        elif action == 'create':
            body = {
                'scm': 'git',
                'name': params.get('name', ''),
                'is_private': params.get('is_private', True)
            }
            return self._make_request('POST', f'/repositories/{workspace}', body)
        elif action == 'delete':
            self._make_request('DELETE', f'/repositories/{workspace}/{repo}')
            return {'deleted': True}
        
        return {'error': f'Unknown action: {action}'}
    
    def _handle_pull_request(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle Pull Request operations"""
        workspace = params.get('workspace', '')
        repo = params.get('repo', '')
        
        if action == 'list':
            state = params.get('state', 'OPEN')
            response = self._make_request('GET', f'/repositories/{workspace}/{repo}/pullrequests?state={state}')
            return {'pull_requests': response.get('values', []), 'count': response.get('pagelen', 0)}
        elif action == 'get':
            pull_request_id = params.get('pull_request_id', '')
            return self._make_request('GET', f'/repositories/{workspace}/{repo}/pullrequests/{pull_request_id}')
        elif action == 'create':
            body = {
                'title': params.get('title', ''),
                'source': {'branch': {'name': params.get('source_branch', '')}},
                'destination': {'branch': {'name': params.get('destination_branch', '')}}
            }
            return self._make_request('POST', f'/repositories/{workspace}/{repo}/pullrequests', body)
        
        return {'error': f'Unknown action: {action}'}
    
    def _handle_issue(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle Issue operations"""
        workspace = params.get('workspace', '')
        repo = params.get('repo', '')
        
        if action == 'list':
            response = self._make_request('GET', f'/repositories/{workspace}/{repo}/issues')
            return {'issues': response.get('values', []), 'count': response.get('pagelen', 0)}
        elif action == 'get':
            issue_id = params.get('issue_id', '')
            return self._make_request('GET', f'/repositories/{workspace}/{repo}/issues/{issue_id}')
        elif action == 'create':
            body = {
                'title': params.get('title', ''),
                'content': {'raw': params.get('description', '')},
                'kind': params.get('kind', 'bug')
            }
            return self._make_request('POST', f'/repositories/{workspace}/{repo}/issues', body)
        
        return {'error': f'Unknown action: {action}'}
