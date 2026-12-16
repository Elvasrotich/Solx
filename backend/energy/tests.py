from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from .models import EnergyListing, Payment, PurchaseRequest, Trade


class PaymentDetailsAccessTests(TestCase):
    def setUp(self):
        user_model = get_user_model()
        self.consumer = user_model.objects.create_user(
            username='consumer', password='test-password', role='CONSUMER'
        )
        self.prosumer = user_model.objects.create_user(
            username='prosumer', password='test-password', role='PROSUMER'
        )
        self.other_user = user_model.objects.create_user(
            username='other', password='test-password', role='CONSUMER'
        )

        listing = EnergyListing.objects.create(
            prosumer=self.prosumer,
            quantity_kwh=Decimal('5.00'),
            remaining_kwh=Decimal('0.00'),
            reserve_price=Decimal('12.00'),
            expiry_time='2030-01-01T00:00:00Z',
            status='SOLD',
        )
        purchase_request = PurchaseRequest.objects.create(
            consumer=self.consumer,
            quantity_kwh=Decimal('5.00'),
            max_price=Decimal('15.00'),
            status='FULFILLED',
        )
        trade = Trade.objects.create(
            listing=listing,
            purchase_request=purchase_request,
            quantity_kwh=Decimal('5.00'),
            price_per_kwh=Decimal('12.00'),
            total_amount=Decimal('60.00'),
            status='PAID',
        )
        self.payment = Payment.objects.create(
            trade=trade,
            payer=self.consumer,
            recipient=self.prosumer,
            amount=Decimal('60.00'),
            payment_method='SIMULATED',
            status='SUCCESSFUL',
            transaction_reference='SIM-TEST-123',
        )
        self.client = APIClient()

    def test_payer_can_view_payment_details(self):
        self.client.force_authenticate(user=self.consumer)

        response = self.client.get(
            f'/api/energy/payments/{self.payment.id}/details/'
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['payer_username'], 'consumer')
        self.assertEqual(response.data['recipient_username'], 'prosumer')
        self.assertEqual(response.data['amount'], '60.00')

    def test_recipient_can_view_payment_details(self):
        self.client.force_authenticate(user=self.prosumer)

        response = self.client.get(
            f'/api/energy/payments/{self.payment.id}/details/'
        )

        self.assertEqual(response.status_code, 200)

    def test_unrelated_user_cannot_view_payment_details(self):
        self.client.force_authenticate(user=self.other_user)

        response = self.client.get(
            f'/api/energy/payments/{self.payment.id}/details/'
        )

        self.assertEqual(response.status_code, 403)

    def test_trade_list_includes_latest_payment_without_per_trade_queries(self):
        self.client.force_authenticate(user=self.consumer)

        with self.assertNumQueries(2):
            response = self.client.get('/api/energy/trades/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data[0]['payment_id'], self.payment.id)
