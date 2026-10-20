"""
Autopilot Configuration
Resources and operations available in Autopilot integration
"""

RESOURCES = {
    'contact': {
        'name': 'Contact',
        'operations': ['upsert', 'delete', 'get', 'getAll'],
        'description': 'Manage Autopilot contacts'
    },
    'contact_journey': {
        'name': 'Contact Journey',
        'operations': ['add'],
        'description': 'Add contacts to journeys/triggers'
    },
    'contact_list': {
        'name': 'Contact List',
        'operations': ['add', 'remove', 'exist', 'getAll'],
        'description': 'Manage contacts within lists'
    },
    'list': {
        'name': 'List',
        'operations': ['create', 'getAll'],
        'description': 'Manage contact lists'
    }
}

CREDENTIALS_SCHEMA = {
    'api_key': {
        'type': 'string',
        'required': True,
        'description': 'Autopilot API key',
        'sensitive': True
    }
}

API_BASE_URL = 'https://api2.autopilotapp.com'
API_VERSION = 'v1'

PAGINATION_DEFAULT = {
    'limit': 50,
    'offset': 0
}

__all__ = [
    'RESOURCES',
    'CREDENTIALS_SCHEMA',
    'API_BASE_URL',
    'API_VERSION',
    'PAGINATION_DEFAULT'
]
