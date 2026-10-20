"""Slack Config"""
RESOURCES = {'message': {'ops': ['send', 'list']}, 'channel': {'ops': ['list', 'get']}, 'user': {'ops': ['me']}}
CREDENTIALS_SCHEMA = {'token': {'type': 'string', 'required': True, 'sensitive': True}}
__all__ = ['RESOURCES', 'CREDENTIALS_SCHEMA']
