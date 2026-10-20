"""
Bubble Configuration
"""

RESOURCES = {
    'database': {
        'operations': ['create', 'get', 'update', 'delete', 'search'],
        'description': 'Manage database objects'
    },
    'workflow': {
        'operations': ['trigger'],
        'description': 'Trigger workflows'
    }
}

CREDENTIALS_SCHEMA = {
    'api_token': {
        'type': 'string',
        'required': True,
        'description': 'Bubble API token',
        'sensitive': True
    },
    'app_name': {
        'type': 'string',
        'required': True,
        'description': 'Bubble app name'
    }
}

__all__ = ['RESOURCES', 'CREDENTIALS_SCHEMA']
