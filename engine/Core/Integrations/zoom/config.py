"""Zoom Configuration"""
RESOURCES = {
    'meeting': {'operations': ['create', 'get', 'list', 'delete'], 'description': 'Manage meetings'},
    'webinar': {'operations': ['create', 'list'], 'description': 'Manage webinars'},
    'user': {'operations': ['me'], 'description': 'User information'}
}
CREDENTIALS_SCHEMA = {'access_token': {'type': 'string', 'required': True, 'description': 'Zoom API access token', 'sensitive': True}}
__all__ = ['RESOURCES', 'CREDENTIALS_SCHEMA']
