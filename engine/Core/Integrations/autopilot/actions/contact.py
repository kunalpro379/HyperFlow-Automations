"""
Autopilot Contact Actions
Handles: upsert, delete, get, getAll
"""

from typing import Dict, Any, List, Optional


class ContactActions:
    """Contact-related operations for Autopilot"""
    
    @staticmethod
    def upsert(client, email: str, additional_fields: Optional[Dict[str, Any]] = None,
               custom_fields: Optional[List[Dict[str, str]]] = None,
               autopilot_list: Optional[str] = None,
               autopilot_session_id: Optional[str] = None,
               new_email: Optional[str] = None) -> Dict[str, Any]:
        """
        Create or update a contact
        
        Args:
            client: Autopilot API client
            email: Contact email address
            additional_fields: Additional contact fields
            custom_fields: Custom field values
            autopilot_list: List to add contact to
            autopilot_session_id: Session ID
            new_email: New email for the contact
        
        Returns:
            Contact data
        """
        body = {'Email': email}
        
        if additional_fields:
            body.update(additional_fields)
        
        if custom_fields:
            body['custom'] = {}
            for cf in custom_fields:
                name = cf.get('key', '').replace(' ', '--')
                field_type = cf.get('type', '')
                body['custom'][f'{field_type}--{name}'] = cf.get('value')
        
        if autopilot_list:
            body['_autopilot_list'] = autopilot_list
        if autopilot_session_id:
            body['_autopilot_session_id'] = autopilot_session_id
        if new_email:
            body['_NewEmail'] = new_email
        
        return client._make_request('POST', '/contact', {'contact': body})
    
    @staticmethod
    def delete(client, contact_id: str) -> Dict[str, Any]:
        """
        Delete a contact
        
        Args:
            client: Autopilot API client
            contact_id: Contact ID to delete
        
        Returns:
            Success status
        """
        client._make_request('DELETE', f'/contact/{contact_id}')
        return {'success': True}
    
    @staticmethod
    def get(client, contact_id: str) -> Dict[str, Any]:
        """
        Get a single contact by ID
        
        Args:
            client: Autopilot API client
            contact_id: Contact ID
        
        Returns:
            Contact data
        """
        return client._make_request('GET', f'/contact/{contact_id}')
    
    @staticmethod
    def get_all(client, return_all: bool = True, limit: int = 50) -> Dict[str, Any]:
        """
        Get all contacts
        
        Args:
            client: Autopilot API client
            return_all: Return all contacts or limit results
            limit: Maximum number of contacts to return
        
        Returns:
            List of contacts
        """
        all_contacts = []
        offset = 0
        
        while True:
            response = client._make_request('GET', f'/contacts?limit={limit}&offset={offset}')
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


__all__ = ['ContactActions']
