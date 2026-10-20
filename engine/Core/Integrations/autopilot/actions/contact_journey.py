"""
Autopilot Contact Journey Actions
Handles: add
"""

from typing import Dict, Any


class ContactJourneyActions:
    """Contact Journey operations for Autopilot"""
    
    @staticmethod
    def add(client, trigger_id: str, contact_id: str) -> Dict[str, Any]:
        """
        Add a contact to a journey/trigger
        
        Args:
            client: Autopilot API client
            trigger_id: Journey trigger ID
            contact_id: Contact ID
        
        Returns:
            Success status
        """
        client._make_request('POST', f'/trigger/{trigger_id}/contact/{contact_id}')
        return {'success': True}


__all__ = ['ContactJourneyActions']
