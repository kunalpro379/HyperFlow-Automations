# Quick Start Guide - N8N Integration Hub

Get up and running with the N8N Integration Hub in 5 minutes.

## Installation

### 1. Prerequisites
- Python 3.8 or higher
- pip package manager

### 2. Install Dependencies
```bash
cd c:\WorkflowEngine\N8N\Integrations
pip install -r requirements.txt
```

### 3. Verify Installation
```python
python -c "from main import IntegrationHub; print('✓ Installation successful')"
```

## Your First Integration Call

### 1. Basic Example - List Integrations

```python
from main import IntegrationHub

# Create hub instance
hub = IntegrationHub()

# List all available integrations
integrations = hub.list_integrations()
print(f"Available: {integrations['available']}")
```

### 2. Autopilot Example - Get Contact

```python
from main import IntegrationHub

hub = IntegrationHub()

# Execute a call
result = hub.execute(
    integration_name='autopilot',
    action='get',
    params={
        'resource': 'contact',
        'contact_id': 'contact_123'
    },
    credentials={
        'api_key': 'your-autopilot-api-key'
    }
)

# Check result
if 'error' in result:
    print(f"Error: {result['error']}")
else:
    print(f"Contact: {result}")
```

### 3. AWS Example - List Lambda Functions

```python
from main import IntegrationHub

hub = IntegrationHub()

result = hub.execute(
    integration_name='aws',
    action='list',
    params={
        'service': 'lambda'
    },
    credentials={
        'aws_access_key_id': 'your-key-id',
        'aws_secret_access_key': 'your-secret-key',
        'region': 'us-east-1'
    }
)

print(f"Lambda Functions: {result}")
```

## Common Patterns

### Pattern 1: Error Handling

```python
result = hub.execute(...)

if 'error' in result:
    print(f"Failed: {result['error']}")
else:
    # Process successful result
    data = result.get('data') or result
    print(f"Success: {data}")
```

### Pattern 2: Working with Pagination

```python
# Get first 20 items
result = hub.execute(
    'autopilot',
    'getall',
    {
        'resource': 'contact',
        'return_all': False,
        'limit': 20
    },
    credentials
)

contacts = result.get('contacts', [])
```

### Pattern 3: Updating Records

```python
# Update a contact
result = hub.execute(
    'autopilot',
    'upsert',
    {
        'resource': 'contact',
        'email': 'user@example.com',
        'additional_fields': {
            'FirstName': 'John',
            'LastName': 'Doe'
        }
    },
    credentials
)
```

## Running Examples

See all usage examples:
```bash
python examples.py
```

Run specific integration examples by uncommenting in `examples.py`:
```python
# Uncomment to run:
# example_autopilot()
# example_aws()
# example_bitly()
```

## Running Tests

Execute the test suite:
```bash
python -m pytest test_integrations.py -v
```

Or use unittest:
```bash
python test_integrations.py
```

## Credentials

### Where to Get Credentials

**Autopilot:**
- Visit: https://app.autopilotapp.com/settings/api
- Get: API Key

**AWS:**
- Visit: https://console.aws.amazon.com/iam/home
- Create: Access Key ID and Secret Access Key

**Bitly:**
- Visit: https://bitly.com/a/sign_up
- Get: API Token from settings

**Bitbucket:**
- Visit: https://bitbucket.org/account/user/username/app-passwords
- Create: App Password

**Bubble:**
- Get: API Token from Settings > API > Token
- App Name: Your Bubble app name

**Cisco Webex:**
- Visit: https://developer.webex.com/
- Get: Access Token

**Cloudflare:**
- Visit: https://dash.cloudflare.com/profile/api-tokens
- Get: API Token and Zone ID

**Cockpit:**
- Get: API Key from your Cockpit installation
- URL: Your Cockpit base URL

### Best Practice: Environment Variables

Store credentials in environment variables:
```bash
# .env file
AUTOPILOT_API_KEY=your-key
AWS_ACCESS_KEY_ID=your-key
AWS_SECRET_ACCESS_KEY=your-secret
```

Load in Python:
```python
import os
from dotenv import load_dotenv

load_dotenv()

credentials = {
    'api_key': os.getenv('AUTOPILOT_API_KEY')
}
```

## Integration Quick Reference

| Integration | Key Parameter | Example |
|------------|---|---|
| Autopilot | `api_key` | `'your-api-key'` |
| AWS | `aws_access_key_id`, `aws_secret_access_key` | `'AKIA...'` |
| Bitly | `access_token` | `'BitlyToken'` |
| Bitbucket | `username`, `app_password` | `'myuser'` |
| Bubble | `api_token`, `app_name` | `'mytoken'` |
| Cisco | `access_token` | `'YT...t'` |
| Cloudflare | `api_token`, `zone_id` | `'token'` |
| Cockpit | `base_url`, `api_key` | `'http://...'` |

## Debugging

### Enable Verbose Logging
```python
import logging

logging.basicConfig(level=logging.DEBUG)

# Now run your integration calls
result = hub.execute(...)
```

### Test Credentials
```python
from main import IntegrationHub

hub = IntegrationHub()

# Get integration instance
integration = hub.get_integration('autopilot', credentials)

# Test credentials
if integration.validate_credentials():
    print("✓ Credentials are valid")
else:
    print("✗ Credentials are invalid")
```

### Check Available Resources
```python
from autopilot.config import RESOURCES

for resource, details in RESOURCES.items():
    print(f"\n{resource}:")
    print(f"  Operations: {', '.join(details['operations'])}")
    print(f"  Description: {details['description']}")
```

## Troubleshooting

### Issue: "Module not found"
**Solution:** Verify integration name is correct:
```python
hub.list_integrations()  # See available integrations
```

### Issue: "Invalid credentials"
**Solution:** Check your credentials are correct:
```python
integration = hub.get_integration('autopilot', {'api_key': 'key'})
print(f"Valid: {integration.validate_credentials()}")
```

### Issue: "Connection timeout"
**Solution:** Check network connectivity and API endpoint:
```python
import requests
response = requests.get('https://api2.autopilotapp.com/v1/contacts/custom_fields', 
                       headers={'autopilot_api_key': 'your-key'},
                       timeout=30)
print(response.status_code)
```

### Issue: "Rate limit exceeded"
**Solution:** Add delays between requests:
```python
import time

for item in items:
    hub.execute(...)
    time.sleep(1)  # Add 1 second delay
```

## Next Steps

1. **Read the README** for comprehensive documentation
2. **Review ARCHITECTURE.md** for design patterns
3. **Check examples.py** for more complex examples
4. **Run tests** to verify everything works
5. **Start building** your integration workflows

## Support

- Documentation: See `README.md`
- Architecture: See `ARCHITECTURE.md`
- Examples: See `examples.py`
- Tests: See `test_integrations.py`
- Official API Docs:
  - Autopilot: https://autopilot.readme.io/
  - AWS: https://docs.aws.amazon.com/
  - Bitly: https://dev.bitly.com/
  - Bitbucket: https://developer.atlassian.com/cloud/bitbucket/
  - Bubble: https://bubble.io/docs
  - Cisco: https://developer.webex.com/
  - Cloudflare: https://developers.cloudflare.com/
  - Cockpit: https://getcockpit.com/

---

**Ready to integrate?** Let's go! 🚀
