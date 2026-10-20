"""
Calendly Configuration
"""

RESOURCES = {
    'event_type': {
        'operations': ['list', 'get', 'create', 'update', 'delete'],
        'description': 'Manage scheduling event types'
    },
    'event': {
        'operations': ['list', 'get', 'cancel'],
        'description': 'Manage scheduled events'
    },
    'availability': {
        'operations': ['get', 'update'],
        'description': 'Manage availability'
    }
}

CREDENTIALS_SCHEMA = {
    'access_token': {
        'type': 'string',
        'required': True,
        'description': 'Calendly API access token',
        'sensitive': True
    }
}

__all__ = ['RESOURCES', 'CREDENTIALS_SCHEMA']
