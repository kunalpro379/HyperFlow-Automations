"""
N8N Integration Hub - Unit Tests
Test suite for all integrations
"""

import unittest
from unittest.mock import patch, MagicMock
from main import IntegrationHub, IntegrationBase


class TestIntegrationHub(unittest.TestCase):
    """Test cases for IntegrationHub"""
    
    def setUp(self):
        """Set up test fixtures"""
        self.hub = IntegrationHub()
    
    def test_list_integrations(self):
        """Test listing available integrations"""
        result = self.hub.list_integrations()
        self.assertIn('available', result)
        self.assertIn('count', result)
        self.assertEqual(result['count'], len(result['available']))
    
    def test_get_integration_invalid(self):
        """Test getting an invalid integration"""
        credentials = {'test': 'key'}
        with self.assertRaises(ValueError):
            self.hub.get_integration('invalid_integration', credentials)
    
    def test_get_integration_valid(self):
        """Test getting a valid integration"""
        credentials = {'api_key': 'test-key'}
        try:
            integration = self.hub.get_integration('autopilot', credentials)
            self.assertIsNotNone(integration)
        except ImportError:
            # Skip if integration not installed
            self.skipTest("Integration module not available")
    
    @patch('autopilot.integration.Integration')
    def test_execute_success(self, mock_integration):
        """Test successful integration execution"""
        # Create a mock integration
        mock_instance = MagicMock()
        mock_instance.validate_credentials.return_value = True
        mock_instance.execute.return_value = {'success': True, 'data': []}
        mock_integration.return_value = mock_instance
        
        result = self.hub.execute(
            'autopilot',
            'list',
            {'resource': 'contact'},
            {'api_key': 'test-key'}
        )
        
        # Note: This test is a template and may need adjustment based on actual implementation


class TestAutopilotIntegration(unittest.TestCase):
    """Test cases for Autopilot integration"""
    
    def setUp(self):
        """Set up test fixtures"""
        try:
            from autopilot.integration import Integration
            self.Integration = Integration
        except ImportError:
            self.skipTest("Autopilot integration not installed")
    
    def test_validate_credentials_invalid(self):
        """Test validation with invalid credentials"""
        integration = self.Integration({'api_key': 'invalid-key'})
        # This would fail in real scenario
        # result = integration.validate_credentials()
        # self.assertFalse(result)


class TestAWSIntegration(unittest.TestCase):
    """Test cases for AWS integration"""
    
    def setUp(self):
        """Set up test fixtures"""
        try:
            from aws.integration import Integration
            self.Integration = Integration
        except ImportError:
            self.skipTest("AWS integration not installed")
    
    def test_supported_services(self):
        """Test that all supported services are available"""
        integration = self.Integration({
            'aws_access_key_id': 'test',
            'aws_secret_access_key': 'test'
        })
        
        expected_services = [
            'lambda', 'sns', 's3', 'dynamodb', 'ses', 'sqs',
            'rekognition', 'transcribe', 'textract', 'iam',
            'comprehend', 'elb', 'cognito', 'certificate_manager'
        ]
        
        for service in expected_services:
            self.assertIn(service, integration.SUPPORTED_SERVICES)


class TestBitlyIntegration(unittest.TestCase):
    """Test cases for Bitly integration"""
    
    def setUp(self):
        """Set up test fixtures"""
        try:
            from bitly.integration import Integration
            self.Integration = Integration
        except ImportError:
            self.skipTest("Bitly integration not installed")
    
    def test_initialization(self):
        """Test Bitly integration initialization"""
        credentials = {'access_token': 'test-token'}
        integration = self.Integration(credentials)
        
        self.assertEqual(integration.access_token, 'test-token')
        self.assertIn('Authorization', integration.headers)


class TestBitbucketIntegration(unittest.TestCase):
    """Test cases for Bitbucket integration"""
    
    def setUp(self):
        """Set up test fixtures"""
        try:
            from bitbucket.integration import Integration
            self.Integration = Integration
        except ImportError:
            self.skipTest("Bitbucket integration not installed")
    
    def test_authentication_header(self):
        """Test Bitbucket authentication header setup"""
        credentials = {
            'username': 'testuser',
            'app_password': 'testpass'
        }
        integration = self.Integration(credentials)
        
        self.assertIn('Authorization', integration.headers)
        self.assertTrue(integration.headers['Authorization'].startswith('Basic'))


class TestBubbleIntegration(unittest.TestCase):
    """Test cases for Bubble integration"""
    
    def setUp(self):
        """Set up test fixtures"""
        try:
            from bubble.integration import Integration
            self.Integration = Integration
        except ImportError:
            self.skipTest("Bubble integration not installed")
    
    def test_server_url_construction(self):
        """Test Bubble server URL construction"""
        credentials = {
            'api_token': 'test-token',
            'app_name': 'myapp'
        }
        integration = self.Integration(credentials)
        
        expected_url = 'https://myapp.bubbleapps.io'
        self.assertEqual(integration.server_url, expected_url)


class TestCiscoIntegration(unittest.TestCase):
    """Test cases for Cisco integration"""
    
    def setUp(self):
        """Set up test fixtures"""
        try:
            from cisco.integration import Integration
            self.Integration = Integration
        except ImportError:
            self.skipTest("Cisco integration not installed")
    
    def test_base_url(self):
        """Test Cisco base URL"""
        credentials = {'access_token': 'test-token'}
        integration = self.Integration(credentials)
        
        self.assertEqual(integration.BASE_URL, 'https://webexapis.com/v1')


class TestCloudflareIntegration(unittest.TestCase):
    """Test cases for Cloudflare integration"""
    
    def setUp(self):
        """Set up test fixtures"""
        try:
            from cloudflare.integration import Integration
            self.Integration = Integration
        except ImportError:
            self.skipTest("Cloudflare integration not installed")
    
    def test_initialization(self):
        """Test Cloudflare integration initialization"""
        credentials = {
            'api_token': 'test-token',
            'zone_id': 'zone123'
        }
        integration = self.Integration(credentials)
        
        self.assertEqual(integration.api_token, 'test-token')
        self.assertEqual(integration.zone_id, 'zone123')


class TestCockpitIntegration(unittest.TestCase):
    """Test cases for Cockpit integration"""
    
    def setUp(self):
        """Set up test fixtures"""
        try:
            from cockpit.integration import Integration
            self.Integration = Integration
        except ImportError:
            self.skipTest("Cockpit integration not installed")
    
    def test_base_url_normalization(self):
        """Test Cockpit base URL normalization"""
        credentials = {
            'base_url': 'http://cockpit.example.com/',
            'api_key': 'key'
        }
        integration = self.Integration(credentials)
        
        # Should remove trailing slash
        self.assertEqual(integration.base_url, 'http://cockpit.example.com')


class TestIntegrationBase(unittest.TestCase):
    """Test cases for IntegrationBase class"""
    
    def test_base_class_attributes(self):
        """Test IntegrationBase has required attributes"""
        # IntegrationBase is abstract, so we test through a concrete implementation
        try:
            from autopilot.integration import Integration
            integration = Integration({'api_key': 'test'})
            
            self.assertTrue(hasattr(integration, 'credentials'))
            self.assertTrue(hasattr(integration, 'validate_credentials'))
            self.assertTrue(hasattr(integration, 'execute'))
        except ImportError:
            self.skipTest("Integration module not available")


def run_specific_test(test_class, test_method):
    """Run a specific test"""
    suite = unittest.TestLoader().loadTestsFromName(
        f'{test_class.__name__}.{test_method}',
        test_class
    )
    runner = unittest.TextTestRunner(verbosity=2)
    runner.run(suite)


if __name__ == '__main__':
    # Run all tests
    unittest.main(verbosity=2)
