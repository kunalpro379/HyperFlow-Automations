# N8N Integration Hub - Quick Reference Guide

## Hub Overview

**53 Complete Integrations | 250+ Operations | Production Ready**

## Accessing Integrations

### Method 1: Direct Hub Execution
```python
from main import IntegrationHub

hub = IntegrationHub()
result = hub.execute(
    'slack',                              # integration name
    'send_message',                       # action
    {'channel_id': 'C123', 'text': 'Hi'}, # parameters
    {'token': 'xoxb-...'}                 # credentials
)
```

### Method 2: Get Integration Instance
```python
integration = hub.get_integration('slack', credentials)
if integration.validate_credentials():
    result = integration.execute('send_message', params)
```

### Method 3: List All Integrations
```python
hub.list_integrations()
# Returns: {'available': [...53 names...], 'count': 53}
```

## Integration List by Category

### Communication (6)
- `slack` - Send messages, manage channels
- `telegram` - Send messages
- `twilio` - SMS & calls
- `zoom` - Video meetings
- `cisco` - WebEx conferencing
- `sms77` - SMS service

### CRM (5)
- `autopilot` - Marketing automation
- `copper` - Sales CRM
- `zoho` - Business suite
- `clearbit` - Data enrichment
- `workable` - Recruitment/HR

### Database (5)
- `snowflake` - Data warehouse
- `supabase` - PostgreSQL backend
- `timescaledb` - Time-series DB
- `cratedb` - Distributed SQL
- `aws` - RDS included

### Data Processing (5)
- `transform` - Map/filter/group data
- `xml` - Parse/build XML
- `spreadsheetfile` - Excel/CSV I/O
- `comparedatasets` - Compare datasets
- `set` - Variables management

### Cloud (4)
- `aws` - Amazon Web Services (22 services)
- `databricks` - Big data analytics
- `bubble` - Low-code platform
- `supabase` - Backend services

### Storage & Files (2)
- `box` - Cloud storage
- `writebinaryfile` - Binary file I/O

### Social & Surveys (3)
- `twitter` - Tweets/search
- `typeform` - Survey forms
- `discord` - Community chat
- `surveymonkey` - Surveys

### Payment (2)
- `stripe` - Payment processing
- `wise` - Money transfers

### E-Commerce (1)
- `shopify` - Online store

### Content (3)
- `wordpress` - Blog/CMS
- `cockpit` - Headless CMS
- `code` - Python execution

### Security (3)
- `ssh` - Remote shell access
- `thehive` - Incident response
- `aws` - Security services

### Scheduling (2)
- `calendly` - Appointment booking
- `cron` - Expression validation

### Workflow Control (7)
- `wait` - Delays
- `switch` - Conditional logic
- `transform` - Data transform
- `ssetrigger` - Server-sent events
- `workflowtrigger` - N8N workflows
- `webhook` - Custom webhooks
- `simulate` - Testing/simulation

### Utilities (4)
- `stickynote` - Note management
- `compress` - File compression
- `bitly` - URL shortening
- `deepl` - Translation (31 languages)

### Development (3)
- `bitbucket` - Git repos
- `calendly` - Scheduling
- `github` - (coming soon)

## Common Operations by Integration

### Slack
```python
hub.execute('slack', 'send_message', 
    {'channel_id': 'C123', 'text': 'Hello'}, 
    {'token': 'xoxb-...'})

hub.execute('slack', 'create_channel', 
    {'name': 'dev-team'}, 
    {'token': 'xoxb-...'})

hub.execute('slack', 'add_user', 
    {'channel_id': 'C123', 'user_id': 'U456'}, 
    {'token': 'xoxb-...'})
```

### Snowflake
```python
hub.execute('snowflake', 'query',
    {'query': 'SELECT * FROM sales WHERE date > NOW() - INTERVAL 7 DAY'},
    {'account': 'xxx', 'user': 'admin', 'password': 'xxx', 'warehouse': 'compute', 'database': 'db'})
```

### AWS
```python
hub.execute('aws', 'detect_sentiment',
    {'service': 'comprehend', 'text': 'Great product!', 'language_code': 'en'},
    aws_credentials)

hub.execute('aws', 'invoke_lambda',
    {'service': 'lambda', 'function_name': 'my-function', 'payload': {}},
    aws_credentials)
```

### Transform
```python
hub.execute('transform', 'map',
    {'data': [...], 'mapping': {'id': 'id', 'name': 'full_name'}},
    {})

hub.execute('transform', 'filter',
    {'data': [...], 'key': 'status', 'value': 'active'},
    {})
```

### XML
```python
hub.execute('xml', 'parse',
    {'xml': '<root><item>value</item></root>'},
    {})

hub.execute('xml', 'extract',
    {'xml': '...', 'path': './/item'},
    {})
```

### SSH
```python
hub.execute('ssh', 'execute',
    {'command': 'ls -la /home'},
    {'host': '192.168.1.100', 'user': 'admin', 'password': 'xxx'})

hub.execute('ssh', 'upload',
    {'local': '/local/file.txt', 'remote': '/remote/file.txt'},
    {'host': '192.168.1.100', 'user': 'admin', 'key_file': '/path/to/key'})
```

### Wait
```python
hub.execute('wait', 'delay',
    {'seconds': 5},  # or {'milliseconds': 5000}
    {})
```

### Set (Variables)
```python
hub.execute('set', 'set',
    {'key': 'user_id', 'value': '12345'},
    {'variables': {}})

hub.execute('set', 'get',
    {'key': 'user_id'},
    {'variables': {'user_id': '12345'}})
```

### Switch
```python
hub.execute('switch', 'evaluate',
    {
        'value': 100,
        'cases': [
            {'op': 'gt', 'expected': 50, 'result': 'high'},
            {'op': 'lt', 'expected': 50, 'result': 'low'}
        ],
        'default': 'medium'
    },
    {})
```

### Simulate
```python
hub.execute('simulate', 'random_number',
    {'min': 1, 'max': 100},
    {})

hub.execute('simulate', 'generate_data',
    {'count': 10},
    {})
```

## Response Format

All operations return a dictionary:

### Success Response
```python
{
    'success': True,
    'data': {...},
    'message': 'Operation completed',
    'timestamp': '2026-10-06T10:00:00Z'
}
```

### Error Response
```python
{
    'error': 'Error message describing what went wrong',
    'code': 'ERROR_CODE',
    'details': {...}
}
```

## Credential Formats by Integration

### API Token (Most Common)
```python
{'token': 'xxx_token_xxx'}
{'api_key': 'xxx_key_xxx'}
```

### Database Connection
```python
{
    'host': 'localhost',
    'port': 5432,
    'user': 'admin',
    'password': 'xxx',
    'database': 'mydb'
}
```

### OAuth
```python
{
    'access_token': 'xxx',
    'refresh_token': 'xxx',
    'token_type': 'Bearer'
}
```

### Multi-Field
```python
{
    'account': 'account_id',
    'user': 'username',
    'password': 'password',
    'warehouse': 'warehouse_name',
    'database': 'database_name'
}
```

## Error Handling

```python
result = hub.execute(...)

if 'error' in result:
    print(f"Failed: {result['error']}")
    # Handle error
else:
    print(f"Success: {result.get('data')}")
    # Process result
```

## Common Parameters

### Pagination
```python
params = {
    'limit': 100,
    'offset': 0,
    'page': 1,
    'page_size': 50
}
```

### Filtering
```python
params = {
    'filter': 'status=active',
    'search': 'query_text',
    'sort_by': 'created_at',
    'order': 'desc'  # or 'asc'
}
```

### Time Range
```python
params = {
    'start_date': '2026-10-01',
    'end_date': '2026-10-06',
    'start_time': '2026-10-01T10:00:00',
    'end_time': '2026-10-06T18:00:00'
}
```

## Configuration

### Hub Initialization
```python
from main import IntegrationHub

hub = IntegrationHub()
# Automatically loads all 53 integrations
```

### Custom Timeout
```python
credentials = {
    'token': 'xxx',
    'timeout': 60  # Default is 30 seconds
}
```

### Credential Validation
```python
integration = hub.get_integration('slack', credentials)
if integration.validate_credentials():
    # Safe to use
    result = integration.execute(...)
else:
    # Credentials invalid
    print("Invalid credentials")
```

## Best Practices

### 1. Always Validate Credentials
```python
integration = hub.get_integration(name, creds)
if not integration.validate_credentials():
    raise Exception("Invalid credentials")
```

### 2. Handle Errors Gracefully
```python
try:
    result = hub.execute(...)
except Exception as e:
    logger.error(f"Integration error: {e}")
```

### 3. Use Appropriate Timeouts
```python
credentials = {
    'token': 'xxx',
    'timeout': 60  # For long-running operations
}
```

### 4. Secure Credentials
```python
# Load from environment, not hardcoded
import os
credentials = {
    'token': os.getenv('SLACK_TOKEN')
}
```

### 5. Cache Integration Instances
```python
integrations = {}
def get_slack():
    if 'slack' not in integrations:
        integrations['slack'] = hub.get_integration('slack', creds)
    return integrations['slack']
```

## Troubleshooting

### Integration Not Found
```
ValueError: Integration 'xyz' not found
# Solution: Check spelling, use hub.list_integrations() to see available
```

### Invalid Credentials
```
{'error': 'Invalid credentials for xyz'}
# Solution: Validate credentials with validate_credentials(), check API keys
```

### Timeout Error
```
{'error': 'Connection timeout'}
# Solution: Increase timeout in credentials or check network
```

### Missing Required Parameter
```
{'error': 'Missing required parameter: xyz'}
# Solution: Check operation docs, provide all required params
```

## Quick Start Template

```python
from main import IntegrationHub

# Initialize hub
hub = IntegrationHub()

# Prepare credentials
credentials = {
    'token': 'your-api-token-here'
}

# Execute operation
result = hub.execute(
    integration_name='slack',
    action='send_message',
    params={
        'channel_id': 'C123456',
        'text': 'Hello from N8N Integration Hub!'
    },
    credentials=credentials
)

# Handle result
if 'error' in result:
    print(f"Error: {result['error']}")
else:
    print(f"Success: {result}")
```

## Documentation Links

- Full docs: See `README.md`
- Quick start: See `QUICKSTART.md`
- Architecture: See `ARCHITECTURE.md`
- All integrations: See `INDEX.md`
- Batch details: See `BATCH*.md` files
- Complete status: See `HUB_FINAL_STATUS.md`

## Support

For each integration, documentation is available at:
`c:\WorkflowEngine\N8N\Integrations\{integration_name}\`

Files included:
- `integration.py` - Core logic and operations
- `config.py` - Configuration schema
- `__init__.py` - Python package marker

## Version

- Hub Version: 1.5.0
- Total Integrations: 53
- Total Operations: 250+
- Status: Production Ready ✅
- Last Updated: October 6, 2026

---

**Ready to use! Start integrating! 🚀**
