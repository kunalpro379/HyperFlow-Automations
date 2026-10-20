"""Twilio"""
RESOURCES = {'sms': {'ops': ['send']}, 'call': {'ops': ['make']}}
CREDENTIALS_SCHEMA = {'account_sid': {'required': True, 'sensitive': True}, 'auth_token': {'required': True, 'sensitive': True}}
__all__ = ['RESOURCES', 'CREDENTIALS_SCHEMA']
