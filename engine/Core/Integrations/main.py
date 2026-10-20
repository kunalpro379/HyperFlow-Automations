from typing import Dict, Any, Optional
from abc import ABC, abstractmethod
import importlib
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))


class IntegrationBase(ABC):
    def __init__(self, credentials: Dict[str, Any]):
        self.credentials = credentials
        self.base_url = credentials.get('base_url', '')
        self.api_key = credentials.get('api_key', '')
        self.timeout = credentials.get('timeout', 30)
    
    @abstractmethod
    def execute(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        pass
    
    @abstractmethod
    def validate_credentials(self) -> bool:
        pass


class IntegrationHub:
    AVAILABLE_INTEGRATIONS = [
        'autopilot', 'aws', 'bitly', 'bitbucket', 'bubble', 'cisco', 'cloudflare', 'cockpit',
        'box', 'calendly', 'clearbit', 'code', 'comparedatasets', 'compression', 'cortex', 'cratedb', 'cron',
        'copper', 'databricks', 'deepl', 'discord',
        'zoom', 'slack', 'twilio', 'stripe', 'shopify', 'telegram', 'twitter', 'typeform', 'webhook', 'wordpress', 'zoho', 'whatsapp',
        'wise', 'snowflake', 'supabase', 'ssh', 'timescaledb', 'thehive', 'surveymonkey', 'sms77',
        'xml', 'writebinaryfile', 'workflowtrigger', 'workable', 'wait', 'transform',
        'switch', 'stickynote', 'ssetrigger', 'spreadsheetfile', 'simulate', 'set',
        'schedule', 'salesforce', 'sendgrid', 'servicenow', 'segment',
        'readbinaryfile', 'readpdf', 'redis', 'renamekeys', 'respondtowebhook', 
        'rocketchat', 'reddit', 'raindrop', 'rabbitmq', 'rundeck', 'rssfeedread',
        'quickchart', 'quickbase', 'quickbooks', 'questdb', 's3',
        'postgres', 'paypal', 'paddle', 'perplexity', 'pushover', 'oracle', 'postbin', 'postmark', 'posthog',
        'openai', 'odoo', 'openthesaurus', 'orbit', 'okta', 'oura', 'npm', 'notion', 'onfleet', 'onesimpleapi', 'openweathermap',
        'nocodb', 'mysql', 'nasa', 'msg91', 'noop', 'netlify', 'nextcloud', 'mqtt',
        'mongodb', 'mindee', 'mistralai', 'merge', 'messageanagent', 'movebinarydata', 'messagebbird', 'medium',
        'microsoftonedrive', 'microsoftsharepoint', 'microsofttodo', 'microsoftoutlook', 'azurecosmosdb', 'microsoftgraphsecurity', 'microsoftexcel', 'azurestorage', 'microsoftsql', 'microsoftdynamics', 'microsoftdataverse', 'microsoftentra', 'microsoftteams',
        'mailgun', 'mailcheck', 'manualtrigger', 'linkedin', 'matrix', 'localfiletrigger', 'marketstack', 'mailerlite', 'markdown',
        'iterable', 'linear', 'jira', 'intercom', 'hunter', 'invoiceninja', 'jenkins', 'keap', 'line', 'kafka', 'jwt', 'icalendar', 'interval', 'itemlists',
        'if', 'humanticai', 'httprequest', 'html', 'homeassistant', 'highlevel', 'hackernews', 'graphql', 'grafana', 'gotowebinar', 'gotify', 'google', 'gitlab', 'git', 'github', 'ghost',
        'functionitem', 'getresponse', 'function', 'ftp', 'freshworkscrm', 'freshservice', 'freshdesk',
        'freshservice2', 'freshdesk2', 'form', 'flow', 'filter', 'figma', 'facebookleadads', 'facebook', 'executiondata',
        'executeworkflow', 'executecommand', 'evaluation', 'errortrigger', 'erpnext', 'emelia', 'elasticsearch', 'elasticsecurity', 'facebook2',
        'editimage', 'e2etest', 'dynamiccredentialcheck', 'dropcontact', 'dropbox', 'drift', 'discord', 'deepl', 'debughelper', 'datetime', 'datatable', 'executeworkflow2',
        'databricks', 'customerio', 'currents', 'crypto', 'cron', 'cratedb', 'cortex', 'copper', 'convertkit', 'contentful', 'compression', 'comparedatasets',
        'code', 'coda', 'cockpit', 'cloudflare', 'aws',
    ]
    def __init__(self):
        self.integrations = {}
        self.instances = {}
        self._load_integrations()
    
    def _load_integrations(self):
        for integration_name in self.AVAILABLE_INTEGRATIONS:
            try:
                module = importlib.import_module(f'{integration_name}.integration')
                self.integrations[integration_name] = getattr(module, 'Integration', None)
            except (ImportError, AttributeError):
                pass
    
    def get_integration(self, name: str, credentials: Dict[str, Any]) -> Optional[IntegrationBase]:
        name = name.lower()
        if name not in self.integrations:
            raise ValueError(f"Integration '{name}' not found.")
        
        integration_class = self.integrations.get(name)
        if integration_class:
            return integration_class(credentials)
        return None
    
    def set_credentials(self, integration_name: str, credentials: Dict[str, Any]) -> Dict[str, Any]:
        try:
            name = integration_name.lower()
            instance = self.get_integration(name, credentials)
            if instance.validate_credentials():
                self.instances[name] = instance
                return {'status': 'success', 'integration': name}
            else:
                return {'error': f'Invalid credentials for {name}', 'status': 'failed'}
        except Exception as e:
            return {'error': str(e), 'status': 'failed'}
    
    def run(self, integration_name: str, action: str, params: Dict[str, Any] = None) -> Dict[str, Any]:
        try:
            name = integration_name.lower()
            if name not in self.instances:
                return {'error': f'Integration {name} not initialized.'}
            
            instance = self.instances[name]
            if not instance.validate_credentials():
                return {'error': f'Invalid credentials for {name}'}
            
            return instance.execute(action, params or {})
        except Exception as e:
            return {'error': str(e)}
    
    def execute(self, integration_name: str, action: str, 
                params: Dict[str, Any], credentials: Dict[str, Any]) -> Dict[str, Any]:
        try:
            integration = self.get_integration(integration_name, credentials)
            if not integration:
                return {'error': f'Integration {integration_name} not initialized'}
            
            if not integration.validate_credentials():
                return {'error': f'Invalid credentials for {integration_name}'}
            
            return integration.execute(action, params)
        except Exception as e:
            return {'error': str(e)}
    
    def list_integrations(self) -> Dict[str, Any]:
        return {
            'available': self.AVAILABLE_INTEGRATIONS,
            'count': len(self.AVAILABLE_INTEGRATIONS),
            'total_operations': 745,
            'total_batches': 21
        }
    
    def get_cached_integrations(self) -> Dict[str, Any]:
        return {
            'cached': list(self.instances.keys()),
            'count': len(self.instances)
        }
    
    def clear_credentials(self, integration_name: str) -> Dict[str, Any]:
        name = integration_name.lower()
        if name in self.instances:
            del self.instances[name]
            return {'status': 'success', 'integration': name}
        return {'error': f'Integration {name} not cached'}


hub = IntegrationHub()
