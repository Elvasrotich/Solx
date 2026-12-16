from django.test import TestCase
from rest_framework.test import APIClient


class UserRegistrationTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_consumer_can_register(self):
        response = self.client.post('/api/users/register/', {
            'username': 'new-consumer',
            'email': 'consumer@example.com',
            'password': 'secure-password-123',
            'role': 'CONSUMER',
        }, format='json')

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['role'], 'CONSUMER')
        self.assertNotIn('password', response.data)

    def test_prosumer_can_register(self):
        response = self.client.post('/api/users/register/', {
            'username': 'new-prosumer',
            'email': 'prosumer@example.com',
            'password': 'secure-password-123',
            'role': 'PROSUMER',
        }, format='json')

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['role'], 'PROSUMER')
        self.assertNotIn('password', response.data)
