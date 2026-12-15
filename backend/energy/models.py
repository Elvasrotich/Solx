
from django.db import models
from django.conf import settings
from django.utils import timezone


class EnergyListing(models.Model):
    STATUS_CHOICES = [
        ('AVAILABLE', 'Available'),
        ('PARTIALLY_SOLD', 'Partially Sold'),
        ('SOLD', 'Sold'),
        ('EXPIRED', 'Expired'),
    ]

    prosumer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='energy_listings'
    )

    quantity_kwh = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    remaining_kwh = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    reserve_price = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    expiry_time = models.DateTimeField()

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='AVAILABLE'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.prosumer.username} - {self.quantity_kwh} kWh"


class PurchaseRequest(models.Model):
    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('PARTIALLY_FULFILLED', 'Partially Fulfilled'),
        ('FULFILLED', 'Fulfilled'),
        ('CANCELLED', 'Cancelled'),
    ]

    consumer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='purchase_requests'
    )

    quantity_kwh = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    max_price = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    status = models.CharField(
        max_length=25,
        choices=STATUS_CHOICES,
        default='PENDING'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.consumer.username} - {self.quantity_kwh} kWh"


class Trade(models.Model):
    STATUS_CHOICES = [
        ('MATCHED', 'Matched'),
        ('AWAITING_PAYMENT', 'Awaiting Payment'),
        ('PAID', 'Paid'),
        ('COMPLETED', 'Completed'),
        ('CANCELLED', 'Cancelled'),
    ]

    listing = models.ForeignKey(
        EnergyListing,
        on_delete=models.PROTECT,
        related_name='trades'
    )

    purchase_request = models.ForeignKey(
        PurchaseRequest,
        on_delete=models.PROTECT,
        related_name='trades'
    )

    quantity_kwh = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    price_per_kwh = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    total_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2
    )

    status = models.CharField(
        max_length=25,
        choices=STATUS_CHOICES,
        default='MATCHED'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Trade #{self.id} - {self.quantity_kwh} kWh"


class Payment(models.Model):
    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('SUCCESSFUL', 'Successful'),
        ('FAILED', 'Failed'),
        ('CANCELLED', 'Cancelled'),
    ]

    PAYMENT_METHOD_CHOICES = [
        ('MPESA', 'M-Pesa'),
        ('SIMULATED', 'Simulated Payment'),
    ]

    trade = models.ForeignKey(
        Trade,
        on_delete=models.PROTECT,
        related_name='payments'
    )

    payer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='payments_made'
    )

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='payments_received'
    )

    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2
    )

    payment_method = models.CharField(
        max_length=20,
        choices=PAYMENT_METHOD_CHOICES,
        default='SIMULATED'
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='PENDING'
    )

    transaction_reference = models.CharField(
        max_length=100,
        blank=True,
        null=True,
        unique=True
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Payment for Trade #{self.trade.id} - {self.status}"
