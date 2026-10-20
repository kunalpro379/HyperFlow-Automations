# N8N Integration Hub - Usage Guide

## Overview

The N8N Integration Hub exposes **216 integrations** across **21 production batches** with **745+ operations**. All integrations are now directly accessible through `main.py` with a clean, simple API.

---

## Quick Start

### 1. Import the Hub

```python
from main import hub

# The hub is a global singleton instance
# No need to create a new one
```

### 2. List All Available Integrations

```python
result = hub.list_integrations()
print(f"Total integrations: {result['count']}")
print(f"Total operations: {result['total_operations']}")
print(f"Available integrations: {result['available']}")
```

**Output:**
```
Total integrations: 216
Total operations: 745+
Available integrations: ['autopilot', 'aws', 'bitly', ...]
```

---

## Usage Patterns

### Pattern 1: One-Off Execution (Simplest)

Use this when you only need to execute once:

```python
result = hub.execute(
    integration_name='slack',
    action='send_message',
    params={
        'channel': '#general',
        'message': 'Hello from N8N!'
    },
    credentials={
        'api_token': 'xoxb-your-token'
    }
)

print(result)  # {'status': 'sent', ...}
```

**Pros:**
- Simple and straightforward
- No state management

**Cons:**
- Slower for multiple operations
- Credentials passed every time

---

### Pattern 2: Cache Credentials (Recommended)

Use this for multiple operations on the same integration:

```python
# Step 1: Set credentials once
cred_result = hub.set_credentials('aws', {
    'access_key': 'YOUR_ACCESS_KEY',
    'secret_key': 'YOUR_SECRET_KEY',
    'region': 'us-east-1'
})
print(cred_result)  # {'status': 'success', ...}

# Step 2: Execute multiple times without passing credentials
result1 = hub.run('aws', 'list_buckets', {})
result2 = hub.run('aws', 'upload_file', {'bucket': 'my-bucket', 'key': 'file.txt', 'body': 'data'})
result3 = hub.run('aws', 'list_objects', {'bucket': 'my-bucket'})

# Clean up when done
hub.clear_credentials('aws')
```

**Pros:**
- Faster for multiple operations
- Cleaner code
- Automatic credential validation

**Cons:**
- Requires credential setup

---

## API Reference

### `hub.list_integrations()`

Returns information about all available integrations.

**Returns:**
```python
{
    'available': [list of 216 integration names],
    'count': 216,
    'total_operations': 745,
    'total_batches': 21
}
```

---

### `hub.set_credentials(integration_name, credentials)`

Cache credentials for an integration.

**Parameters:**
- `integration_name` (str): Name of the integration (e.g., 'aws', 'slack', 'github')
- `credentials` (dict): Credential dictionary (varies by integration)

**Returns:**
```python
{
    'status': 'success',  # or 'failed'
    'integration': 'aws',
    'message': 'Credentials validated and cached'
}
```

**Example:**
```python
hub.set_credentials('github', {
    'token': 'ghp_xxxxxxxxxxxx'
})

hub.set_credentials('databricks', {
    'base_url': 'https://yourworkspace.cloud.databricks.com',
    'token': 'dapi_xxxxxxxxxxxxxxxx'
})
```

---

### `hub.run(integration_name, action, params)`

Execute an action using cached credentials.

**Parameters:**
- `integration_name` (str): Integration name
- `action` (str): Action to execute
- `params` (dict): Action parameters (default: {})

**Returns:**
```python
# Success result (varies by integration)
{
    'status': 'success',
    'data': {...}
}

# Error result
{
    'error': 'Error message'
}
```

**Example:**
```python
# GitHub: Create an issue
result = hub.run('github', 'create_issue', {
    'owner': 'myorg',
    'repo': 'myrepo',
    'title': 'Bug: Something broken',
    'description': 'This is broken'
})

# Slack: Send message
result = hub.run('slack', 'send_message', {
    'channel': '#notifications',
    'message': 'Deployment complete!'
})

# AWS: Upload file
result = hub.run('aws', 'upload_file', {
    'bucket': 'my-bucket',
    'key': 'uploads/file.txt',
    'body': 'file content'
})
```

---

### `hub.execute(integration_name, action, params, credentials)`

Execute an action with credentials passed inline (one-off).

**Parameters:**
- `integration_name` (str): Integration name
- `action` (str): Action to execute
- `params` (dict): Action parameters
- `credentials` (dict): Credentials (required)

**Returns:** Same as `hub.run()`

**Example:**
```python
result = hub.execute(
    'slack',
    'send_message',
    {
        'channel': '#alerts',
        'message': 'System alert!'
    },
    {
        'api_token': 'xoxb-token-here'
    }
)
```

---

### `hub.get_cached_integrations()`

Get list of initialized (cached) integrations.

**Returns:**
```python
{
    'cached': ['aws', 'github', 'slack'],
    'count': 3
}
```

---

### `hub.clear_credentials(integration_name)`

Clear cached credentials for an integration.

**Parameters:**
- `integration_name` (str): Integration name

**Returns:**
```python
{
    'status': 'success',
    'integration': 'aws',
    'message': 'Credentials cleared'
}
```

---

## Examples by Integration Category

### Cloud Integrations

```python
# AWS
hub.set_credentials('aws', {
    'access_key': 'AKIA...',
    'secret_key': 'wJalr...',
    'region': 'us-east-1'
})
buckets = hub.run('aws', 'list_buckets', {})

# Databricks
hub.set_credentials('databricks', {
    'base_url': 'https://workspace.cloud.databricks.com',
    'token': 'dapi_...'
})
clusters = hub.run('databricks', 'list_clusters', {})

# Cloudflare
hub.set_credentials('cloudflare', {
    'token': 'your-token',
    'zone_id': 'zone-id'
})
hub.run('cloudflare', 'purge_cache', {})
```

### CRM Integrations

```python
# Salesforce
hub.set_credentials('salesforce', {
    'instance_url': 'https://your.salesforce.com',
    'client_id': 'your-client-id',
    'client_secret': 'your-secret',
    'username': 'user@example.com',
    'password': 'password'
})
leads = hub.run('salesforce', 'query', {'query': 'SELECT Id FROM Lead'})

# HubSpot
hub.set_credentials('hubspot', {
    'api_key': 'xxxxxxx-xxxx-xxxx-xxxx-xxxxxxx'
})
contacts = hub.run('hubspot', 'get_contacts', {})
```

### Communication Integrations

```python
# Slack
hub.set_credentials('slack', {
    'api_token': 'xoxb-xxxx-xxxx-xxxx'
})
hub.run('slack', 'send_message', {
    'channel': '#general',
    'message': 'Hello team!'
})

# Discord
hub.set_credentials('discord', {
    'webhook_url': 'https://discord.com/api/webhooks/...'
})
hub.run('discord', 'send_message', {
    'message': 'Hello from N8N!'
})

# Twilio
hub.set_credentials('twilio', {
    'account_sid': 'ACxxxxxxx',
    'auth_token': 'your-token'
})
hub.run('twilio', 'send_sms', {
    'from_number': '+1234567890',
    'to_number': '+0987654321',
    'message': 'Hello!'
})
```

### Database Integrations

```python
# PostgreSQL
hub.set_credentials('postgres', {
    'host': 'localhost',
    'port': 5432,
    'username': 'user',
    'password': 'pass',
    'database': 'mydb'
})
result = hub.run('postgres', 'query', {'query': 'SELECT * FROM users'})

# MongoDB
hub.set_credentials('mongodb', {
    'connection_string': 'mongodb://...'
})
docs = hub.run('mongodb', 'find', {
    'database': 'mydb',
    'collection': 'users',
    'filter': {'status': 'active'}
})

# Elasticsearch
hub.set_credentials('elasticsearch', {
    'base_url': 'http://localhost:9200',
    'username': 'elastic',
    'password': 'password'
})
results = hub.run('elasticsearch', 'search', {
    'index': 'logs',
    'query': {'match_all': {}}
})
```

### Development Integrations

```python
# GitHub
hub.set_credentials('github', {
    'token': 'ghp_xxxxxxxxxxxxxxxx'
})
issues = hub.run('github', 'list_issues', {
    'owner': 'myorg',
    'repo': 'myrepo'
})

# GitLab
hub.set_credentials('gitlab', {
    'base_url': 'https://gitlab.com',
    'token': 'glpat-xxxxxxxxxxxxxx'
})
projects = hub.run('gitlab', 'list_projects', {})

# Jenkins
hub.set_credentials('jenkins', {
    'base_url': 'http://jenkins.local',
    'username': 'admin',
    'api_token': 'token'
})
result = hub.run('jenkins', 'trigger_job', {
    'job_name': 'deploy-prod'
})
```

---

## Error Handling

All operations return dictionaries. Check for errors:

```python
result = hub.run('aws', 'list_buckets', {})

if 'error' in result:
    print(f"Error: {result['error']}")
else:
    print(f"Success: {result}")
```

---

## Available Integrations by Batch

### Batch 1 (8): autopilot, aws, bitly, bitbucket, bubble, cisco, cloudflare, cockpit
### Batch 2 (10): box, calendly, clearbit, code, comparedatasets, compression, cortex, cratedb, cron
### Batch 3 (4): copper, databricks, deepl, discord
### Batch 4 (11): zoom, slack, twilio, stripe, shopify, telegram, twitter, typeform, webhook, wordpress, zoho, whatsapp
### Batch 5 (20): wise, snowflake, supabase, ssh, timescaledb, thehive, surveymonkey, sms77, xml, writebinaryfile, workflowtrigger, workable, wait, transform, switch, stickynote, ssetrigger, spreadsheetfile, simulate, set
### Batch 6 (5): schedule, salesforce, sendgrid, servicenow, segment
### Batch 7 (15): readbinaryfile, readpdf, redis, renamekeys, respondtowebhook, rocketchat, reddit, raindrop, rabbitmq, rundeck, rssfeedread, quickchart, quickbase, quickbooks, questdb, s3
### Batch 8 (9): postgres, paypal, paddle, perplexity, pushover, oracle, postbin, postmark, posthog
### Batch 9 (11): openai, odoo, openthesaurus, orbit, okta, oura, npm, notion, onfleet, onesimpleapi, openweathermap
### Batch 10 (8): nocodb, mysql, nasa, msg91, noop, netlify, nextcloud, mqtt
### Batch 11 (8): mongodb, mindee, mistralai, merge, messageanagent, movebinarydata, messagebbird, medium
### Batch 12 (13): microsoftonedrive, microsoftsharepoint, microsofttodo, microsoftoutlook, azurecosmosdb, microsoftgraphsecurity, microsoftexcel, azurestorage, microsoftsql, microsoftdynamics, microsoftdataverse, microsoftentra, microsoftteams
### Batch 13 (10): mailgun, mailcheck, manualtrigger, linkedin, matrix, localfiletrigger, marketstack, mailerlite, markdown
### Batch 14 (14): iterable, linear, jira, intercom, hunter, invoiceninja, jenkins, keap, line, kafka, jwt, icalendar, interval, itemlists
### Batch 15 (16): if, humanticai, httprequest, html, homeassistant, highlevel, hackernews, graphql, grafana, gotowebinar, gotify, google, gitlab, git, github, ghost
### Batch 16 (7): functionitem, getresponse, function, ftp, freshworkscrm, freshservice, freshdesk
### Batch 17 (9): freshservice2, freshdesk2, form, flow, filter, figma, facebookleadads, facebook, executiondata
### Batch 18 (9): executeworkflow, executecommand, evaluation, errortrigger, erpnext, emelia, elasticsearch, elasticsecurity, facebook2
### Batch 19 (12): editimage, e2etest, dynamiccredentialcheck, dropcontact, dropbox, drift, discord, deepl, debughelper, datetime, datatable, executeworkflow2
### Batch 20 (12): databricks, customerio, currents, crypto, cron, cratedb, cortex, copper, convertkit, contentful, compression, comparedatasets
### Batch 21 (5): code, coda, cockpit, cloudflare, aws

---

## Tips & Best Practices

1. **Cache credentials for efficiency** - Use `set_credentials()` for multiple operations
2. **Handle errors gracefully** - Always check for 'error' key in response
3. **Use consistent naming** - Integration names are lowercase
4. **Validate early** - `set_credentials()` validates automatically
5. **Clean up** - Call `clear_credentials()` when done with an integration
6. **Check docs** - Each integration has specific required/optional params

---

**Version**: 3.8.0  
**Total Integrations**: 216  
**Total Operations**: 745+  
**Total Lines of Code**: 20000+
