"""
Bitly Configuration
Operations available in Bitly integration
"""

OPERATIONS = {
    'shorten': {
        'name': 'Shorten Link',
        'description': 'Create a shortened URL'
    },
    'expand': {
        'name': 'Expand Link',
        'description': 'Expand a shortened URL'
    },
    'get': {
        'name': 'Get Link Details',
        'description': 'Get detailed information about a link'
    },
    'list': {
        'name': 'List Links',
        'description': 'List all shortened links'
    }
}

CREDENTIALS_SCHEMA = {
    'access_token': {
        'type': 'string',
        'required': True,
        'description': 'Bitly API Access Token',
        'sensitive': True
    }
}

__all__ = [
    'OPERATIONS',
    'CREDENTIALS_SCHEMA'
]
