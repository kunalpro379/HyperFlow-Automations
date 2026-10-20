"""
Bitly Integration
Handles URL shortening and link operations
"""

from typing import Dict, Any, Optional
import requests
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from main import IntegrationBase


class Integration(IntegrationBase):
    """Bitly Integration Implementation"""
    
    BASE_URL = 'https://api-ssl.bitly.com/v4'
    
    def __init__(self, credentials: Dict[str, Any]):
        super().__init__(credentials)
        self.access_token = credentials.get('access_token', '')
        self.headers = {
            'Authorization': f'Bearer {self.access_token}',
            'Content-Type': 'application/json'
        }
    
    def validate_credentials(self) -> bool:
        """Validate Bitly token"""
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
        """Execute Bitly actions"""
        action = action.lower()
        
        if action == 'shorten':
            return self._shorten_link(params)
        elif action == 'expand':
            return self._expand_link(params)
        elif action == 'get':
            return self._get_link(params)
        elif action == 'list':
            return self._list_links(params)
        else:
            return {'error': f'Unknown action: {action}'}
    
    def _make_request(self, method: str, endpoint: str, data: Optional[Dict] = None) -> Dict[str, Any]:
        """Make HTTP request to Bitly API"""
        url = f'{self.BASE_URL}{endpoint}'
        
        if method.upper() == 'GET':
            response = requests.get(url, headers=self.headers, timeout=self.timeout)
        elif method.upper() == 'POST':
            response = requests.post(url, json=data, headers=self.headers, timeout=self.timeout)
        elif method.upper() == 'PATCH':
            response = requests.patch(url, json=data, headers=self.headers, timeout=self.timeout)
        else:
            raise ValueError(f'Unsupported HTTP method: {method}')
        
        response.raise_for_status()
        try:
            return response.json() if response.text else {}
        except:
            return {'raw': response.text}
    
    def _shorten_link(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Shorten a URL"""
        long_url = params.get('long_url', '')
        title = params.get('title', '')
        tags = params.get('tags', [])
        
        body = {
            'long_url': long_url,
            'title': title,
            'tags': tags
        }
        
        return self._make_request('POST', '/shorten', body)
    
    def _expand_link(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Expand a shortened URL"""
        bitlink = params.get('bitlink', '')
        return self._make_request('GET', f'/expand?bitlink={bitlink}')
    
    def _get_link(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Get link details"""
        bitlink = params.get('bitlink', '')
        return self._make_request('GET', f'/bitlinks/{bitlink}')
    
    def _list_links(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """List all links"""
        limit = params.get('limit', 50)
        response = self._make_request('GET', f'/user/links?limit={limit}')
        return {'links': response.get('links', []), 'count': len(response.get('links', []))}
