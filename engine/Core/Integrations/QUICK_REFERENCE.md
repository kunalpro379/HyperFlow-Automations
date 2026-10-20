# N8N Integration Hub - Quick Reference Guide

Fast lookup for the most common integrations and operations.

---

## MOST POPULAR INTEGRATIONS

### Slack
**Send messages, manage channels, get user info**
```python
from main import hub

hub.set_credentials('slack', {'token': 'xoxb-xxx'})

# Send message
hub.run('slack', 'send', {
    'resource': 'message',
    'channel_id': 'C123456',
    'text': 'Hello World!'
})

# List channels
hub.run('slack', 'list', {'resource': 'channel'})

# Get current user
hub.run('slack', 'me', {'resource': 'user'})
```

### AWS
**S3 buckets, Lambda, EC2, and more**
```python
hub.set_credentials('aws', {
    'access_key': 'AKIA...',
    'secret_key': 'wJalr...',
    'region': 'us-east-1'
})

# List S3 buckets
hub.run('aws', 'list_buckets', {})

# Upload file
hub.run('aws', 'upload_file', {
    'bucket': 'my-bucket',
    'key': 'file.txt',
    'body': 'file contents'
})

# Invoke Lambda
hub.run('aws', 'invoke_lambda', {
    'function_name': 'my-function',
    'payload': {'key': 'value'}
})
```

### Stripe
**Create customers, charges, invoices**
```python
hub.set_credentials('stripe', {'api_key': 'sk_test_xxx'})

# Create customer
hub.run('stripe', 'create', {
    'resource': 'customer',
    'email': 'user@example.com',
    'name': 'John Doe'
})

# List customers
hub.run('stripe', 'list', {'resource': 'customer'})

# Create charge
hub.run('stripe', 'create', {
    'resource': 'charge',
    'amount': 999,  # $9.99
    'currency': 'usd',
    'source': 'tok_visa'
})
```

### GitHub
**Create issues, manage repos, read commits**
```python
hub.set_credentials('github', {'token': 'ghp_xxx'})

# Create issue
hub.run('github', 'create_issue', {
    'owner': 'user',
    'repo': 'repo-name',
    'title': 'Bug Report',
    'description': 'Description here'
})

# List repos
hub.run('github', 'list_repos', {'owner': 'user'})

# Get commits
hub.run('github', 'get_commits', {
    'owner': 'user',
    'repo': 'repo-name'
})
```

### PostgreSQL
**Query, insert, update, delete**
```python
hub.set_credentials('postgres', {
    'host': 'localhost',
    'port': 5432,
    'username': 'user',
    'password': 'pass',
    'database': 'mydb'
})

# Select query
hub.run('postgres', 'query', {
    'query': 'SELECT * FROM users WHERE status = %s',
    'params': ['active']
})

# Insert
hub.run('postgres', 'execute', {
    'query': 'INSERT INTO users (name, email) VALUES (%s, %s)',
    'params': ['John', 'john@example.com']
})
```

### MongoDB
**Find, insert, update, delete documents**
```python
hub.set_credentials('mongodb', {
    'connection_string': 'mongodb://localhost:27017'
})

# Find documents
hub.run('mongodb', 'find', {
    'database': 'mydb',
    'collection': 'users',
    'filter': {'status': 'active'}
})

# Insert document
hub.run('mongodb', 'insert', {
    'database': 'mydb',
    'collection': 'users',
    'document': {'name': 'John', 'email': 'john@example.com'}
})

# Update
hub.run('mongodb', 'update', {
    'database': 'mydb',
    'collection': 'users',
    'filter': {'_id': '123'},
    'update': {'$set': {'status': 'inactive'}}
})
```

### OpenAI
**Chat, completions, embeddings**
```python
hub.set_credentials('openai', {'api_key': 'sk-xxx'})

# Chat completion
hub.run('openai', 'chat_completion', {
    'model': 'gpt-4',
    'messages': [
        {'role': 'user', 'content': 'What is Python?'}
    ]
})

# Text completion
hub.run('openai', 'text_completion', {
    'model': 'gpt-3.5-turbo',
    'prompt': 'The capital of France is'
})
```

### Twilio
**Send SMS, make calls, manage messages**
```python
hub.set_credentials('twilio', {
    'account_sid': 'AC...',
    'auth_token': 'token...',
    'from_number': '+1234567890'
})

# Send SMS
hub.run('twilio', 'send_sms', {
    'to': '+9876543210',
    'message': 'Hello from Twilio!'
})

# Make call
hub.run('twilio', 'make_call', {
    'to': '+9876543210',
    'url': 'http://example.com/voice'
})
```

### Shopify
**Get products, orders, customers**
```python
hub.set_credentials('shopify', {
    'shop': 'myshop',
    'access_token': 'shpat_xxx'
})

# Get products
hub.run('shopify', 'get_products', {})

# Get orders
hub.run('shopify', 'get_orders', {'status': 'any'})

# Get customers
hub.run('shopify', 'get_customers', {})
```

### Google Sheets
**Read, write, append to sheets**
```python
hub.set_credentials('google', {'api_key': 'AIzaSyD...'})

# Read values
hub.run('google', 'read_values', {
    'spreadsheet_id': '1BxiMVs0XRA5nFMoog...',
    'range': 'Sheet1!A1:B2'
})

# Write values
hub.run('google', 'write_values', {
    'spreadsheet_id': '1BxiMVs0XRA5nFMoog...',
    'range': 'Sheet1!A1',
    'values': [['Name', 'Age'], ['John', '30']]
})

# Append values
hub.run('google', 'append_values', {
    'spreadsheet_id': '1BxiMVs0XRA5nFMoog...',
    'range': 'Sheet1!A:B',
    'values': [['Jane', '25']]
})
```

---

## INTEGRATION CATEGORIES

### Business & Enterprise
- Salesforce
- ServiceNow
- Oracle
- SAP

### Payments & Commerce
- Stripe
- PayPal
- Shopify
- Square

### Communication
- Slack
- Twilio
- Microsoft Teams
- Discord
- Telegram

### Data & Analytics
- Databricks
- Snowflake
- BigQuery
- Tableau

### Databases
- PostgreSQL
- MongoDB
- MySQL
- Redis
- Elasticsearch

### Development
- GitHub
- GitLab
- Jenkins
- Docker
- AWS

### AI & ML
- OpenAI
- Mistral AI
- Perplexity
- Claude

### Cloud Platforms
- AWS
- Google Cloud
- Microsoft Azure
- Databricks

### Email & Marketing
- SendGrid
- Mailgun
- Convertkit
- HubSpot

---

## CREDENTIAL TYPES

### API Key
```python
hub.set_credentials('integration', {'api_key': 'xxx'})
```

### Bearer Token
```python
hub.set_credentials('integration', {'token': 'Bearer xxx'})
```

### Basic Auth
```python
hub.set_credentials('integration', {
    'username': 'user',
    'password': 'pass'
})
```

### OAuth Token
```python
hub.set_credentials('integration', {'access_token': 'xxx'})
```

### Database Connection
```python
hub.set_credentials('postgres', {
    'host': 'localhost',
    'port': 5432,
    'username': 'user',
    'password': 'pass',
    'database': 'mydb'
})
```

### AWS
```python
hub.set_credentials('aws', {
    'access_key': 'AKIA...',
    'secret_key': 'wJalr...',
    'region': 'us-east-1'
})
```

---

## COMMON PATTERNS

### Pattern 1: List & Filter
```python
# List items
items = hub.run('github', 'list_repos', {'owner': 'user'})

# Filter results
active = [i for i in items.get('items', []) if i['status'] == 'active']
```

### Pattern 2: CRUD Operations
```python
# Create
hub.run('mongodb', 'insert', {...})

# Read
hub.run('mongodb', 'find', {...})

# Update
hub.run('mongodb', 'update', {...})

# Delete
hub.run('mongodb', 'delete', {...})
```

### Pattern 3: Batch Operations
```python
for item in items:
    result = hub.run('slack', 'send', {
        'resource': 'message',
        'channel_id': item['channel'],
        'text': f"Processing {item['name']}"
    })
    print(f"Sent to {item['channel']}: {result}")
```

### Pattern 4: Error Handling
```python
result = hub.run('stripe', 'create', {...})

if 'error' in result:
    print(f"Error: {result['error']}")
    # Handle error
else:
    print(f"Success: {result['id']}")
    # Use result
```

### Pattern 5: Conditional Execution
```python
# Set credentials
cred = hub.set_credentials('aws', creds)

if 'error' in cred:
    print("Invalid credentials")
else:
    # Execute operations
    hub.run('aws', 'list_buckets', {})
```

---

## PERFORMANCE TIPS

1. **Cache credentials for batch operations**
   ```python
   hub.set_credentials('slack', creds)
   for msg in messages:
       hub.run('slack', 'send', msg)
   hub.clear_credentials('slack')
   ```

2. **Use one-off for single operations**
   ```python
   hub.execute('slack', 'send', params, creds)
   ```

3. **Handle timeouts gracefully**
   ```python
   try:
       result = hub.run('api', 'action', params)
   except TimeoutError:
       print("Operation timed out")
   ```

4. **Batch process in chunks**
   ```python
   for chunk in chunks(items, 100):
       # Process chunk
       process_items(chunk)
   ```

---

## TROUBLESHOOTING

### Integration not found
```python
# Check available integrations
hub.list_integrations()
```

### Invalid credentials
```python
# Validate credentials before using
cred_result = hub.set_credentials('slack', {'token': 'xxx'})
if 'error' in cred_result:
    print(f"Invalid: {cred_result['error']}")
```

### Operation failed
```python
result = hub.run('integration', 'action', params)
if 'error' in result:
    print(f"Error: {result['error']}")
    # Check action name and parameters
```

### Timeout issues
- All operations default to 30-second timeout
- Adjust in credentials: `{'timeout': 60}`
- Use for long-running operations

---

## GETTING HELP

1. **List available operations**: Check integration folder
2. **Review credentials**: Check `config.py` in integration folder
3. **See examples**: Check `DEMO.py`
4. **Read full docs**: Check `USAGE_GUIDE.md`

---

**Last Updated**: October 6, 2026  
**Hub Version**: 1.0.0 - Production Ready

