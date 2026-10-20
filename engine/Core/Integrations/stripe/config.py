"""Stripe"""
RESOURCES={'customer':{'ops':['create','list']},'charge':{'ops':['create']}}
CREDENTIALS_SCHEMA={'api_key':{'required':True,'sensitive':True}}
__all__=['RESOURCES','CREDENTIALS_SCHEMA']
