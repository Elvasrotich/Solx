
from rest_framework import serializers
from django.utils import timezone

from .models import (
    EnergyListing,
    PurchaseRequest,
    Trade,
    Payment
)


class EnergyListingSerializer(serializers.ModelSerializer):
    prosumer_username = serializers.CharField(
        source='prosumer.username',
        read_only=True
    )

    class Meta:
        model = EnergyListing
        fields = [
            'id',
            'prosumer',
            'prosumer_username',
            'quantity_kwh',
            'remaining_kwh',
            'reserve_price',
            'expiry_time',
            'status',
            'created_at',
        ]
        read_only_fields = [
            'id',
            'prosumer',
            'remaining_kwh',
            'status',
            'created_at',
        ]

    def validate_quantity_kwh(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "Energy quantity must be greater than zero."
            )
        return value

    def validate_reserve_price(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "Reserve price must be greater than zero."
            )
        return value

    def validate_expiry_time(self, value):
        if value <= timezone.now():
            raise serializers.ValidationError(
                "Expiry time must be in the future."
            )
        return value


class PurchaseRequestSerializer(serializers.ModelSerializer):
    consumer_username = serializers.CharField(
        source='consumer.username',
        read_only=True
    )

    class Meta:
        model = PurchaseRequest
        fields = [
            'id',
            'consumer',
            'consumer_username',
            'quantity_kwh',
            'max_price',
            'status',
            'created_at',
        ]
        read_only_fields = [
            'id',
            'consumer',
            'consumer_username',
            'status',
            'created_at',
        ]

    def validate_quantity_kwh(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "Requested energy must be greater than zero."
            )
        return value

    def validate_max_price(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "Maximum price must be greater than zero."
            )
        return value


class TradeSerializer(serializers.ModelSerializer):
    prosumer_username = serializers.CharField(
        source='listing.prosumer.username',
        read_only=True
    )

    consumer_username = serializers.CharField(
        source='purchase_request.consumer.username',
        read_only=True
    )

    payment_status = serializers.SerializerMethodField()
    payment_id = serializers.SerializerMethodField()
    payment_method = serializers.SerializerMethodField()
    transaction_reference = serializers.SerializerMethodField()

    def get_latest_payment(self, obj):
        if hasattr(obj, 'ordered_payments'):
            return obj.ordered_payments[0] if obj.ordered_payments else None
        return obj.payments.order_by('-created_at').first()

    def get_payment_status(self, obj):
        payment = self.get_latest_payment(obj)
        return payment.status if payment else None

    def get_payment_id(self, obj):
        payment = self.get_latest_payment(obj)
        return payment.id if payment else None

    def get_payment_method(self, obj):
        payment = self.get_latest_payment(obj)
        return payment.payment_method if payment else None

    def get_transaction_reference(self, obj):
        payment = self.get_latest_payment(obj)
        return payment.transaction_reference if payment else None

    class Meta:
        model = Trade
        fields = [
            'id',
            'prosumer_username',
            'consumer_username',
            'quantity_kwh',
            'price_per_kwh',
            'total_amount',
            'status',
            'payment_status',
            'payment_id',
            'payment_method',
            'transaction_reference',
            'created_at',
        ]
        read_only_fields = fields


class PaymentSerializer(serializers.ModelSerializer):
    payer_username = serializers.CharField(
        source='payer.username',
        read_only=True
    )

    recipient_username = serializers.CharField(
        source='recipient.username',
        read_only=True
    )

    trade_id = serializers.IntegerField(
        source='trade.id',
        read_only=True
    )

    class Meta:
        model = Payment
        fields = [
            'id',
            'trade_id',
            'payer_username',
            'recipient_username',
            'amount',
            'payment_method',
            'status',
            'transaction_reference',
            'created_at',
            'updated_at',
        ]
        read_only_fields = fields
