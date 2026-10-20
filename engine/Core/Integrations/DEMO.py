#!/usr/bin/env python3
"""
N8N Integration Hub - Demo Script
Shows all usage patterns for executing integrations
"""

from main import hub

def demo():
    print("=" * 70)
    print("N8N INTEGRATION HUB - DEMO")
    print("=" * 70)
    
    # Demo 1: List all integrations
    print("\n[1] LIST ALL INTEGRATIONS")
    print("-" * 70)
    result = hub.list_integrations()
    print(f"✓ Total integrations: {result['count']}")
    print(f"✓ Total operations: {result['total_operations']}+")
    print(f"✓ Total batches: {result['total_batches']}")
    print(f"✓ First 10: {result['available'][:10]}")
    
    # Demo 2: One-off execution (Slack example)
    print("\n[2] ONE-OFF EXECUTION (Slack)")
    print("-" * 70)
    print("Pattern: hub.execute('slack', 'send_message', params, credentials)")
    result = hub.execute(
        'slack',
        'send_message',
        {
            'channel': '#general',
            'message': 'Hello from N8N Integration Hub!'
        },
        {
            'api_token': 'xoxb-demo-token'  # Invalid token, just for demo
        }
    )
    print(f"Result: {result}")
    
    # Demo 3: Set credentials for AWS
    print("\n[3] CACHE CREDENTIALS (AWS)")
    print("-" * 70)
    print("Pattern: hub.set_credentials('aws', credentials)")
    cred_result = hub.set_credentials('aws', {
        'access_key': 'AKIAIOSFODNN7EXAMPLE',
        'secret_key': 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
        'region': 'us-east-1'
    })
    print(f"Result: {cred_result}")
    
    # Demo 4: Execute using cached credentials
    print("\n[4] EXECUTE USING CACHED CREDENTIALS (AWS)")
    print("-" * 70)
    print("Pattern: hub.run('aws', 'list_buckets', params)")
    result = hub.run('aws', 'list_buckets', {})
    print(f"Result: {result}")
    
    # Demo 5: Multiple operations
    print("\n[5] MULTIPLE OPERATIONS WITH CACHED CREDENTIALS")
    print("-" * 70)
    print("Running multiple AWS operations...")
    
    ops = [
        ('list_buckets', {}),
        ('list_objects', {'bucket': 'my-bucket'}),
        ('upload_file', {'bucket': 'my-bucket', 'key': 'test.txt', 'body': 'test data'})
    ]
    
    for action, params in ops:
        result = hub.run('aws', action, params)
        status = "✓" if 'error' not in result else "✗"
        print(f"  {status} aws.{action}: {str(result)[:50]}...")
    
    # Demo 6: Check cached integrations
    print("\n[6] CHECK CACHED INTEGRATIONS")
    print("-" * 70)
    cached = hub.get_cached_integrations()
    print(f"Cached: {cached['cached']} (count: {cached['count']})")
    
    # Demo 7: Clear credentials
    print("\n[7] CLEAR CACHED CREDENTIALS")
    print("-" * 70)
    clear_result = hub.clear_credentials('aws')
    print(f"Result: {clear_result}")
    
    # Demo 8: Show different integration examples
    print("\n[8] EXAMPLES FOR DIFFERENT INTEGRATIONS")
    print("-" * 70)
    
    examples = {
        'github': {
            'action': 'create_issue',
            'params': {'owner': 'org', 'repo': 'repo', 'title': 'Bug', 'description': 'desc'},
            'credentials': {'token': 'ghp_xxxx'}
        },
        'slack': {
            'action': 'send_message',
            'params': {'channel': '#channel', 'message': 'msg'},
            'credentials': {'api_token': 'xoxb-xxxx'}
        },
        'databricks': {
            'action': 'list_clusters',
            'params': {},
            'credentials': {'base_url': 'https://workspace.cloud.databricks.com', 'token': 'dapi_xxxx'}
        },
        'postgres': {
            'action': 'query',
            'params': {'query': 'SELECT * FROM users'},
            'credentials': {'host': 'localhost', 'port': 5432, 'username': 'user', 'password': 'pass', 'database': 'db'}
        },
        'mongodb': {
            'action': 'find',
            'params': {'database': 'db', 'collection': 'users', 'filter': {'status': 'active'}},
            'credentials': {'connection_string': 'mongodb://localhost:27017'}
        }
    }
    
    for integration_name, example in examples.items():
        print(f"\n  {integration_name.upper()}")
        print(f"    Action: {example['action']}")
        print(f"    Params: {example['params']}")
        print(f"    Usage: hub.execute('{integration_name}', '{example['action']}', params, creds)")
    
    # Demo 9: Summary
    print("\n[9] API SUMMARY")
    print("-" * 70)
    api_methods = [
        ("hub.list_integrations()", "List all 216 integrations"),
        ("hub.set_credentials(name, creds)", "Cache credentials for an integration"),
        ("hub.run(name, action, params)", "Execute using cached credentials"),
        ("hub.execute(name, action, params, creds)", "Execute one-off with inline credentials"),
        ("hub.get_cached_integrations()", "List cached/initialized integrations"),
        ("hub.clear_credentials(name)", "Clear cached credentials"),
    ]
    
    for method, description in api_methods:
        print(f"  • {method:<45} - {description}")
    
    print("\n" + "=" * 70)
    print("✅ Demo Complete!")
    print("=" * 70)
    print("\nNext steps:")
    print("1. Read USAGE_GUIDE.md for detailed documentation")
    print("2. Check individual integration folders for specific operations")
    print("3. Use hub.execute() for one-off operations")
    print("4. Use hub.set_credentials() + hub.run() for multiple operations")
    print("\n")

if __name__ == '__main__':
    demo()
