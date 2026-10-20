"""
Autopilot List Actions
Handles: create, getAll
"""

from typing import Dict, Any


class ListActions:
    """List operations for Autopilot"""
    
    @staticmethod
    def create(client, name: str) -> Dict[str, Any]:
        """
        Create a new list
        
        Args:
            client: Autopilot API client
            name: List name
        
        Returns:
            Created list data
        """
        body = {'name': name}
        return client._make_request('POST', '/list', body)
    
    @staticmethod
    def get_all(client, return_all: bool = True, limit: int = 50) -> Dict[str, Any]:
        """
        Get all lists
        
        Args:
            client: Autopilot API client
            return_all: Return all lists or limit results
            limit: Maximum number of lists to return
        
        Returns:
            List of lists
        """
        response = client._make_request('GET', '/lists')
        lists = response.get('lists', [])
        
        if not return_all:
            lists = lists[:limit]
        
        return {'lists': lists, 'count': len(lists)}


__all__ = ['ListActions']
