# N8N Integration Hub - Architecture Documentation

## Overview

The N8N Integration Hub is a Python-based system that provides unified access to multiple third-party service integrations. It follows a modular, extensible architecture designed for maintainability and scalability.

## Core Architecture

### 1. Base Class: `IntegrationBase`

Located in `main.py`, this abstract class defines the interface that all integrations must implement:

```python
class IntegrationBase(ABC):
    def __init__(self, credentials: Dict[str, Any])
    def execute(self, action: str, params: Dict[str, Any]) -> Dict[str, Any]
    def validate_credentials(self) -> bool
```

**Responsibilities:**
- Credential management
- Request/response handling
- Error management

### 2. Hub Class: `IntegrationHub`

The central orchestrator that manages all integrations:

**Key Features:**
- Dynamic module loading
- Integration factory
- Request routing
- Centralized error handling

**Methods:**
- `get_integration(name, credentials)` - Get integration instance
- `execute(integration_name, action, params, credentials)` - Execute action
- `list_integrations()` - List all available integrations

## Integration Structure

Each integration follows a consistent folder structure:

```
integration_name/
├── __init__.py              # Package exports
├── integration.py           # Main implementation class
├── config.py               # Configuration and metadata
└── actions/                # (Optional) Action modules
    ├── __init__.py
    ├── action1.py
    └── action2.py
```

### Integration Components

#### 1. `integration.py`
Main implementation class that inherits from `IntegrationBase`:
- Handles API communication
- Implements all actions for the integration
- Manages service-specific logic
- Handles authentication

#### 2. `config.py`
Metadata and configuration:
- `RESOURCES` or `OPERATIONS` - Available operations
- `CREDENTIALS_SCHEMA` - Required credentials
- API constants and defaults

#### 3. `actions/` (Optional)
Separate modules for organizing complex operations:
- Keeps `integration.py` clean
- Improves maintainability
- Allows for code reuse

## Integration Flow

```
┌─────────────────────────────────────────┐
│  Client Code                            │
│  hub.execute('autopilot', ...)          │
└──────────────────┬──────────────────────┘
                   │
┌──────────────────▼──────────────────────┐
│  IntegrationHub                         │
│  - Routes request                       │
│  - Gets integration instance            │
│  - Validates credentials                │
└──────────────────┬──────────────────────┘
                   │
┌──────────────────▼──────────────────────┐
│  Integration Instance                   │
│  - Executes action                      │
│  - Makes API calls                      │
│  - Handles errors                       │
└──────────────────┬──────────────────────┘
                   │
┌──────────────────▼──────────────────────┐
│  Response                               │
│  {success: true, data: {...}}           │
│  OR                                     │
│  {error: "error message"}               │
└─────────────────────────────────────────┘
```

## Design Patterns

### 1. Factory Pattern
`IntegrationHub.get_integration()` creates integration instances dynamically.

### 2. Strategy Pattern
Different integrations implement different strategies for the same actions (CRUD operations).

### 3. Template Method Pattern
`IntegrationBase` defines the template for integration behavior.

### 4. Module Loading Pattern
Integrations are loaded dynamically from folder structure using `importlib`.

## Data Flow

### Request Structure
```json
{
  "integration_name": "autopilot",
  "action": "upsert",
  "params": {
    "resource": "contact",
    "email": "user@example.com",
    "additional_fields": {}
  },
  "credentials": {
    "api_key": "xxx"
  }
}
```

### Response Structure
**Success:**
```json
{
  "success": true,
  "data": {...}
}
```

**Error:**
```json
{
  "error": "Error description",
  "resource": "contact",
  "action": "upsert"
}
```

## Adding New Integrations

### Step-by-Step Guide

1. **Create folder structure:**
   ```
   integrations/new_service/
   ├── __init__.py
   ├── integration.py
   └── config.py
   ```

2. **Implement `integration.py`:**
   ```python
   from main import IntegrationBase
   
   class Integration(IntegrationBase):
       def __init__(self, credentials):
           super().__init__(credentials)
           # Service-specific initialization
       
       def validate_credentials(self):
           # Validate credentials
           pass
       
       def execute(self, action, params):
           # Route to specific action handlers
           pass
   ```

3. **Create `config.py`:**
   ```python
   RESOURCES = {
       'resource_name': {
           'operations': ['create', 'read', 'update', 'delete'],
           'description': 'Resource description'
       }
   }
   
   CREDENTIALS_SCHEMA = {
       'api_key': {
           'type': 'string',
           'required': True,
           'description': 'API key',
           'sensitive': True
       }
   }
   ```

4. **Create `__init__.py`:**
   ```python
   from .integration import Integration
   from .config import RESOURCES, CREDENTIALS_SCHEMA
   
   __all__ = ['Integration', 'RESOURCES', 'CREDENTIALS_SCHEMA']
   ```

5. **Update `main.py`:**
   Add integration name to `AVAILABLE_INTEGRATIONS` list.

6. **Add dependencies:**
   Update `requirements.txt` if needed.

## Error Handling Strategy

### Validation Errors
- Invalid credentials before execution
- Return: `{'error': 'Invalid credentials'}`

### Request Errors
- API communication failures
- Return: `{'error': 'API error description'}`

### Business Logic Errors
- Invalid parameters
- Missing required fields
- Return: `{'error': 'Business logic error'}`

## Security Considerations

### 1. Credential Handling
- Credentials passed at runtime, not stored
- Sensitive fields marked in config
- No logging of credentials

### 2. API Key Management
- Stored in environment variables or secure vaults
- Never exposed in code or logs
- Validated before use

### 3. HTTPS Only
- All API communications use HTTPS
- SSL certificate verification enabled

### 4. Rate Limiting
- Respect API rate limits
- Implement exponential backoff for retries
- Queue requests if needed

## Performance Optimization

### 1. Connection Pooling
- Reuse HTTP connections
- Maintain client instances in integration

### 2. Pagination
- Support pagination for list operations
- Configurable limits
- Offset-based or cursor-based

### 3. Caching
- Cache authentication tokens
- Cache lookup data (lists, options)
- Configurable TTL

### 4. Async Support
- Future: Add async/await support
- Use `aiohttp` for async HTTP requests

## Testing Strategy

### Unit Tests
- Test each integration independently
- Mock external API calls
- Test error scenarios

### Integration Tests
- Test real API calls (with test credentials)
- Verify end-to-end workflows
- Use test data/fixtures

### Test Structure
```
test_integrations.py
├── TestIntegrationHub
├── TestAutopilotIntegration
├── TestAWSIntegration
├── ... (more integrations)
```

## Deployment

### Prerequisites
- Python 3.8+
- pip or conda
- Environment variables for credentials

### Installation
```bash
pip install -r requirements.txt
```

### Configuration
```python
from main import IntegrationHub

hub = IntegrationHub()
# Ready to use
```

### Docker Deployment
```dockerfile
FROM python:3.9-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .

CMD ["python", "main.py"]
```

## Monitoring and Logging

### Logging Strategy
- Log all integration calls
- Log errors with context
- Avoid logging credentials
- Use structured logging

### Metrics to Track
- Request count per integration
- Success/failure rates
- Response times
- Error types

## Future Enhancements

1. **Async Support** - Add async/await for concurrent requests
2. **Webhook Support** - Handle incoming webhooks from services
3. **Advanced Caching** - Redis-based caching layer
4. **Rate Limiting** - Built-in rate limit management
5. **Retry Logic** - Automatic retry with exponential backoff
6. **GraphQL Support** - Support GraphQL-based APIs
7. **Batch Operations** - Batch multiple requests
8. **Data Transformation** - Built-in data mapping/transformation

## Troubleshooting

### Common Issues

**1. Module Not Found**
- Check integration name is in `AVAILABLE_INTEGRATIONS`
- Verify folder structure
- Check `__init__.py` exports

**2. Invalid Credentials**
- Verify credential keys match schema
- Check for typos in API keys
- Ensure required credentials are provided

**3. API Errors**
- Check API rate limits
- Verify base URLs are correct
- Check API documentation for changes

**4. Import Errors**
- Run `pip install -r requirements.txt`
- Check Python version (3.8+)
- Verify all dependencies are installed

## File Structure Summary

```
Integrations/
├── main.py                          # Hub and base class
├── requirements.txt                 # Dependencies
├── README.md                        # User documentation
├── ARCHITECTURE.md                  # This file
├── examples.py                      # Usage examples
├── test_integrations.py             # Test suite
├── autopilot/                       # Autopilot integration
│   ├── __init__.py
│   ├── integration.py
│   ├── config.py
│   └── actions/
│       ├── __init__.py
│       ├── contact.py
│       ├── contact_journey.py
│       ├── contact_list.py
│       └── list.py
├── aws/                             # AWS integration
│   ├── __init__.py
│   ├── integration.py
│   └── config.py
├── bitly/                           # Bitly integration
├── bitbucket/                       # Bitbucket integration
├── bubble/                          # Bubble integration
├── cisco/                           # Cisco integration
├── cloudflare/                      # Cloudflare integration
└── cockpit/                         # Cockpit integration
```

---

**Version:** 1.0.0
**Last Updated:** October 2026
**Author:** Development Team
