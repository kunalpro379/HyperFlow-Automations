"""
Cisco Configuration
"""

RESOURCES = {
    'meeting': {
        'operations': ['create', 'get', 'list', 'update', 'delete'],
        'description': 'Manage meetings'
    },
    'message': {
        'operations': ['send', 'get', 'list', 'delete'],
        'description': 'Manage messages'
    },
    'room': {
        'operations': ['create', 'get', 'list', 'update', 'delete'],
        'description': 'Manage rooms'
    }
}

CREDENTIALS_SCHEMA = {
    'access_token': {
        'type': 'string',
        'required': True,
        'description': 'Cisco Webex access token',
        'sensitive': True
    }
}

__all__ = ['RESOURCES', 'CREDENTIALS_SCHEMA']
