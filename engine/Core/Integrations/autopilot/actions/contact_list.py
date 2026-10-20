"""
Autopilot Contact List Actions
Handles: add, remove, exist, getAll
"""

from typing import Dict, Any


class ContactListActions:
    """Contact List operations for Autopilot"""
    
    @staticmethod
    def add(client, list_id: str, contact_id: str) -> Dict[str, Any]:
        """
        Add a contact to a list
        
        Args:
            client: Autopilot API client
            list_id: List ID
            contact_id: Contact ID
        
        Returns:
            Success status
        """
        client._make_request('POST', f'/list/{list_id}/contact/{contact_id}')
        return {'success': True}
    
    @staticmethod
    def remove(client, list_id: str, contact_id: str) -> Dict[str, Any]:
        """
        Remove a contact from a list
        
        Args:
            client: Autopilot API client
            list_id: List ID
            contact_id: Contact ID
        
        Returns:
            Success status
        """
        client._make_request('DELETE', f'/list/{list_id}/contact/{contact_id}')
        return {'success': True}
    
    @staticmethod
    def exist(client, list_id: str, contact_id: str) -> Dict[str, Any]:
        """
        Check if a contact exists in a list
        
        Args:
            client: Autopilot API client
            list_id: List ID
            contact_id: Contact ID
        
        Returns:
            Existence status
        """
        try:
            client._make_request('GET', f'/list/{list_id}/contact/{contact_id}')
            return {'exist': True}
        except:
            return {'exist': False}
    
    @staticmethod
    def get_all(client, list_id: str, return_all: bool = True, limit: int = 50) -> Dict[str, Any]:
        """
        Get all contacts in a list
        
        Args:
            client: Autopilot API client
            list_id: List ID
            return_all: Return all contacts or limit results
            limit: Maximum number of contacts to return
        
        Returns:
            List of contacts
        """
        all_contacts = []
        offset = 0
        
        while True:
            response = client._make_request('GET', f'/list/{list_id}/contacts?limit={limit}&offset={offset}')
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


__all__ = ['ContactListActions']
