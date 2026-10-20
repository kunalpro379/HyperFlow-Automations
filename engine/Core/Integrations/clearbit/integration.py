"""
Clearbit Integration
Company and person data enrichment
"""

from typing import Dict, Any, Optional
import requests
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase


class Integration(IntegrationBase):
    """Clearbit Integration Implementation"""
    
    BASE_URL = 'https://api.clearbit.com/v1'
    
    def __init__(self, credentials: Dict[str, Any]):
        super().__init__(credentials)
        self.api_key = credentials.get('api_key', '')
        self.headers = {
            'Authorization': f'Bearer {self.api_key}',
            'Content-Type': 'application/json'
        }
    
    def validate_credentials(self) -> bool:
        """Validate Clearbit credentials"""
        try:
            response = requests.get(
                f'{self.BASE_URL}/domains/google.com',
                headers=self.headers,
                timeout=self.timeout
            )
            return response.status_code in [200, 401]
        except Exception:
            return False
    
    def execute(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Execute Clearbit actions"""
        resource = params.get('resource', '').lower()
        action = action.lower()
        
        try:
            if resource == 'company':
                return self._handle_company(action, params)
            elif resource == 'person':
                return self._handle_person(action, params)
            else:
                return {'error': f'Unknown resource: {resource}'}
        except Exception as e:
            return {'error': str(e)}
    
    def _make_request(self, method: str, endpoint: str, data: Optional[Dict] = None) -> Dict[str, Any]:
        """Make HTTP request to Clearbit API"""
        url = f'{self.BASE_URL}{endpoint}'
        
        if method.upper() == 'GET':
            response = requests.get(url, headers=self.headers, timeout=self.timeout)
        elif method.upper() == 'POST':
            response = requests.post(url, json=data, headers=self.headers, timeout=self.timeout)
        else:
            raise ValueError(f'Unsupported HTTP method: {method}')
        
        response.raise_for_status()
        try:
            return response.json() if response.text else {}
        except:
            return {'raw': response.text}
    
    def _handle_company(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle Company operations: lookup"""
        if action == 'lookup':
            domain = params.get('domain', '')
            webhook_url = params.get('webhook_url')
            
            endpoint = f'/domains/{domain}'
            if webhook_url:
                endpoint += f'?webhook_url={webhook_url}'
            
            return self._make_request('GET', endpoint)
        
        elif action == 'lookup_by_email':
            email = params.get('email', '')
            return self._make_request('GET', f'/emails/{email}')
        
        return {'error': f'Unknown action: {action}'}
    
    def _handle_person(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle Person operations: lookup, lookup_by_email"""
        if action == 'lookup':
            first_name = params.get('first_name', '')
            last_name = params.get('last_name', '')
            domain = params.get('domain', '')
            email = params.get('email', '')
            
            endpoint = '/people/search'
            query_params = []
            
            if first_name:
                query_params.append(f'first_name={first_name}')
            if last_name:
                query_params.append(f'last_name={last_name}')
            if domain:
                query_params.append(f'domain={domain}')
            if email:
                query_params.append(f'email={email}')
            
            if query_params:
                endpoint += '?' + '&'.join(query_params)
            
            return self._make_request('GET', endpoint)
        
        elif action == 'lookup_by_email':
            email = params.get('email', '')
            return self._make_request('GET', f'/emails/{email}')
        
        return {'error': f'Unknown action: {action}'}
