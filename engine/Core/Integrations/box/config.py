"""
Box Configuration
"""

RESOURCES = {
    'file': {
        'operations': ['get', 'upload', 'delete', 'list', 'share'],
        'description': 'Manage files'
    },
    'folder': {
        'operations': ['get', 'create', 'list', 'delete'],
        'description': 'Manage folders'
    }
}

CREDENTIALS_SCHEMA = {
    'access_token': {
        'type': 'string',
        'required': True,
        'description': 'Box API access token',
        'sensitive': True
    }
}

__all__ = ['RESOURCES', 'CREDENTIALS_SCHEMA']
