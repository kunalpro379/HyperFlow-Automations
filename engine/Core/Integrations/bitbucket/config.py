"""
Bitbucket Configuration
"""

RESOURCES = {
    'repository': {
        'operations': ['get', 'list', 'create', 'delete'],
        'description': 'Manage repositories'
    },
    'pull_request': {
        'operations': ['list', 'get', 'create'],
        'description': 'Manage pull requests'
    },
    'issue': {
        'operations': ['list', 'get', 'create'],
        'description': 'Manage issues'
    }
}

CREDENTIALS_SCHEMA = {
    'username': {
        'type': 'string',
        'required': True,
        'description': 'Bitbucket username'
    },
    'app_password': {
        'type': 'string',
        'required': True,
        'description': 'Bitbucket app password or token',
        'sensitive': True
    }
}

__all__ = ['RESOURCES', 'CREDENTIALS_SCHEMA']
