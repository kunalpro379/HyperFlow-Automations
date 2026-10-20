"""
Clearbit Configuration
"""

RESOURCES = {
    'company': {
        'operations': ['lookup', 'lookup_by_email'],
        'description': 'Lookup company information'
    },
    'person': {
        'operations': ['lookup', 'lookup_by_email'],
        'description': 'Lookup person information'
    }
}

CREDENTIALS_SCHEMA = {
    'api_key': {
        'type': 'string',
        'required': True,
        'description': 'Clearbit API key',
        'sensitive': True
    }
}

__all__ = ['RESOURCES', 'CREDENTIALS_SCHEMA']
