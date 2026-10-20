"""
N8N Integration Hub - Usage Examples
Demonstrates how to use various integrations
"""

from main import IntegrationHub

# Initialize the hub
hub = IntegrationHub()


def example_autopilot():
    """Example: Autopilot Integration"""
    print("\n=== Autopilot Examples ===")
    
    credentials = {
        'api_key': 'your-autopilot-api-key'
    }
    
    # Upsert a contact
    result = hub.execute(
        'autopilot',
        'upsert',
        {
            'resource': 'contact',
            'email': 'john@example.com',
            'additional_fields': {
                'FirstName': 'John',
                'LastName': 'Doe'
            }
        },
        credentials
    )
    print(f"Upsert contact: {result}")
    
    # Get all contacts
    result = hub.execute(
        'autopilot',
        'getall',
        {
            'resource': 'contact',
            'return_all': False,
            'limit': 10
        },
        credentials
    )
    print(f"Get all contacts: {result}")


def example_aws():
    """Example: AWS Integration"""
    print("\n=== AWS Examples ===")
    
    credentials = {
        'aws_access_key_id': 'your-access-key',
        'aws_secret_access_key': 'your-secret-key',
        'region': 'us-east-1'
    }
    
    # Invoke Lambda function
    result = hub.execute(
        'aws',
        'invoke',
        {
            'service': 'lambda',
            'function_name': 'my-function',
            'payload': {'test': 'data'},
            'invocation_type': 'RequestResponse'
        },
        credentials
    )
    print(f"Lambda invoke: {result}")
    
    # List S3 objects
    result = hub.execute(
        'aws',
        'list_objects',
        {
            'service': 's3',
            'bucket': 'my-bucket',
            'prefix': 'documents/'
        },
        credentials
    )
    print(f"S3 objects: {result}")


def example_bitly():
    """Example: Bitly Integration"""
    print("\n=== Bitly Examples ===")
    
    credentials = {
        'access_token': 'your-bitly-token'
    }
    
    # Shorten a URL
    result = hub.execute(
        'bitly',
        'shorten',
        {
            'long_url': 'https://example.com/very/long/url/path',
            'title': 'My Shortened Link'
        },
        credentials
    )
    print(f"Shortened URL: {result}")
    
    # Expand a shortened URL
    result = hub.execute(
        'bitly',
        'expand',
        {
            'bitlink': 'bit.ly/abc123'
        },
        credentials
    )
    print(f"Expanded URL: {result}")


def example_bitbucket():
    """Example: Bitbucket Integration"""
    print("\n=== Bitbucket Examples ===")
    
    credentials = {
        'username': 'your-username',
        'app_password': 'your-app-password'
    }
    
    # List repositories
    result = hub.execute(
        'bitbucket',
        'list',
        {
            'resource': 'repository',
            'workspace': 'my-workspace'
        },
        credentials
    )
    print(f"Repositories: {result}")
    
    # Create a pull request
    result = hub.execute(
        'bitbucket',
        'create',
        {
            'resource': 'pull_request',
            'workspace': 'my-workspace',
            'repo': 'my-repo',
            'title': 'Feature: Add new feature',
            'source_branch': 'feature-branch',
            'destination_branch': 'main'
        },
        credentials
    )
    print(f"Created PR: {result}")


def example_bubble():
    """Example: Bubble Integration"""
    print("\n=== Bubble Examples ===")
    
    credentials = {
        'api_token': 'your-bubble-token',
        'app_name': 'your-app-name'
    }
    
    # Create a database entry
    result = hub.execute(
        'bubble',
        'create',
        {
            'resource': 'database',
            'thing_name': 'User',
            'data': {
                'email': 'user@example.com',
                'name': 'John Doe',
                'signup_date': '2026-10-06'
            }
        },
        credentials
    )
    print(f"Created entry: {result}")
    
    # Search database
    result = hub.execute(
        'bubble',
        'search',
        {
            'resource': 'database',
            'thing_name': 'User',
            'constraints': ['email = user@example.com']
        },
        credentials
    )
    print(f"Search results: {result}")


def example_cisco():
    """Example: Cisco (Webex) Integration"""
    print("\n=== Cisco Webex Examples ===")
    
    credentials = {
        'access_token': 'your-webex-token'
    }
    
    # Create a meeting
    result = hub.execute(
        'cisco',
        'create',
        {
            'resource': 'meeting',
            'title': 'Team Standup',
            'start': '2026-10-06T10:00:00Z',
            'end': '2026-10-06T10:30:00Z',
            'invitees': ['user1@example.com', 'user2@example.com']
        },
        credentials
    )
    print(f"Created meeting: {result}")
    
    # Send a message
    result = hub.execute(
        'cisco',
        'send',
        {
            'resource': 'message',
            'room_id': 'room123',
            'text': 'Hello team!'
        },
        credentials
    )
    print(f"Sent message: {result}")


def example_cloudflare():
    """Example: Cloudflare Integration"""
    print("\n=== Cloudflare Examples ===")
    
    credentials = {
        'api_token': 'your-cloudflare-token',
        'zone_id': 'your-zone-id'
    }
    
    # Create a DNS record
    result = hub.execute(
        'cloudflare',
        'create',
        {
            'resource': 'dns_record',
            'type': 'A',
            'name': 'www.example.com',
            'content': '192.0.2.1',
            'ttl': 3600
        },
        credentials
    )
    print(f"Created DNS record: {result}")
    
    # List DNS records
    result = hub.execute(
        'cloudflare',
        'list',
        {
            'resource': 'dns_record',
            'type': 'A'
        },
        credentials
    )
    print(f"DNS records: {result}")


def example_cockpit():
    """Example: Cockpit Integration"""
    print("\n=== Cockpit CMS Examples ===")
    
    credentials = {
        'base_url': 'http://cockpit.example.com',
        'api_key': 'your-api-key'
    }
    
    # Create a collection entry
    result = hub.execute(
        'cockpit',
        'create',
        {
            'resource': 'collection',
            'collection_name': 'posts',
            'data': {
                'title': 'First Post',
                'content': 'This is my first blog post',
                'author': 'John Doe'
            }
        },
        credentials
    )
    print(f"Created entry: {result}")
    
    # List collection entries
    result = hub.execute(
        'cockpit',
        'list',
        {
            'resource': 'collection',
            'collection_name': 'posts',
            'limit': 20
        },
        credentials
    )
    print(f"Posts: {result}")


def main():
    """Run all examples"""
    print("N8N Integration Hub - Usage Examples")
    print("=" * 50)
    
    # List available integrations
    integrations = hub.list_integrations()
    print(f"\nAvailable Integrations: {integrations['available']}")
    print(f"Total: {integrations['count']}")
    
    # Uncomment the examples you want to run
    # (Remember to provide valid credentials first)
    
    # example_autopilot()
    # example_aws()
    # example_bitly()
    # example_bitbucket()
    # example_bubble()
    # example_cisco()
    # example_cloudflare()
    # example_cockpit()
    
    print("\n" + "=" * 50)
    print("Note: Uncomment the example functions and provide valid credentials to test")


if __name__ == '__main__':
    main()
