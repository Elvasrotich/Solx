
import uuid

from django.conf import settings
from django.utils import timezone
from django.db import transaction
from django.db.models import Prefetch, Sum

from rest_framework import generics, permissions, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.views import APIView
from rest_framework.response import Response

from .models import EnergyListing, PurchaseRequest, Trade, Payment
from .serializers import (
    EnergyListingSerializer,
    PurchaseRequestSerializer,
    TradeSerializer,
    PaymentSerializer,
)
from .matching import match_purchase_request


class EnergyListingListCreateView(generics.ListCreateAPIView):
    serializer_class = EnergyListingSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return EnergyListing.objects.filter(
            status__in=['AVAILABLE', 'PARTIALLY_SOLD'],
            expiry_time__gt=timezone.now()
        ).order_by('-created_at')

    def perform_create(self, serializer):
        if self.request.user.role != 'PROSUMER':
            raise PermissionDenied(
                "Only prosumers can publish energy listings."
            )

        serializer.save(
            prosumer=self.request.user,
            remaining_kwh=serializer.validated_data['quantity_kwh']
        )


class PurchaseRequestListCreateView(generics.ListCreateAPIView):
    serializer_class = PurchaseRequestSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return PurchaseRequest.objects.filter(
            consumer=self.request.user
        ).order_by('-created_at')

    def perform_create(self, serializer):
        if self.request.user.role != 'CONSUMER':
            raise PermissionDenied(
                "Only consumers can submit purchase requests."
            )

        serializer.save(consumer=self.request.user)


class MatchPurchaseRequestView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, request_id):
        if request.user.role != 'CONSUMER':
            raise PermissionDenied(
                "Only consumers can trigger purchase matching."
            )

        try:
            purchase_request = PurchaseRequest.objects.get(
                id=request_id,
                consumer=request.user
            )
        except PurchaseRequest.DoesNotExist:
            return Response(
                {"error": "Purchase request not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        trades = match_purchase_request(purchase_request.id)

        return Response(
            {
                "message": "Matching process completed.",
                "trades_created": len(trades),
                "trades": [
                    {
                        "trade_id": trade.id,
                        "quantity_kwh": str(trade.quantity_kwh),
                        "price_per_kwh": str(trade.price_per_kwh),
                        "total_amount": str(trade.total_amount),
                        "status": trade.status,
                    }
                    for trade in trades
                ],
            },
            status=status.HTTP_200_OK
        )


class TradeListView(generics.ListAPIView):
    serializer_class = TradeSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        if user.role == 'PROSUMER':
            queryset = Trade.objects.filter(
                listing__prosumer=user
            )

        elif user.role == 'CONSUMER':
            queryset = Trade.objects.filter(
                purchase_request__consumer=user
            )

        else:
            return Trade.objects.none()

        return queryset.select_related(
            'listing__prosumer', 'purchase_request__consumer'
        ).prefetch_related(
            Prefetch(
                'payments',
                queryset=Payment.objects.order_by('-created_at'),
                to_attr='ordered_payments',
            )
        ).order_by('-created_at')


class PaymentInitiateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, trade_id):
        user = request.user

        if user.role != 'CONSUMER':
            raise PermissionDenied(
                "Only consumers can initiate payments."
            )

        try:
            trade = Trade.objects.select_for_update().select_related(
                'listing',
                'purchase_request'
            ).get(
                id=trade_id,
                purchase_request__consumer=user
            )
        except Trade.DoesNotExist:
            return Response(
                {"error": "Trade not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if trade.status not in ['MATCHED', 'AWAITING_PAYMENT']:
            return Response(
                {"error": "This trade is not awaiting payment."},
                status=status.HTTP_400_BAD_REQUEST
            )

        existing_payment = Payment.objects.filter(
            trade=trade,
            status__in=['PENDING', 'SUCCESSFUL']
        ).first()

        if existing_payment:
            return Response(
                {
                    "message": "A pending or successful payment already exists.",
                    "payment": PaymentSerializer(existing_payment).data
                },
                status=status.HTTP_200_OK
            )

        payment_method = request.data.get(
            'payment_method',
            'SIMULATED'
        )

        if payment_method not in ['SIMULATED', 'MPESA']:
            return Response(
                {"error": "Invalid payment method."},
                status=status.HTTP_400_BAD_REQUEST
            )

        payment = Payment.objects.create(
            trade=trade,
            payer=user,
            recipient=trade.listing.prosumer,
            amount=trade.total_amount,
            payment_method=payment_method,
            status='PENDING'
        )

        return Response(
            {
                "message": "Payment initiated successfully.",
                "payment": PaymentSerializer(payment).data
            },
            status=status.HTTP_201_CREATED
        )

class PaymentDetailsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, payment_id):
        payment = Payment.objects.filter(
            id=payment_id
        ).first()

        if payment is None:
            return Response(
                {"error": "Payment not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if request.user.id not in (payment.payer_id, payment.recipient_id):
            raise PermissionDenied('You cannot view this payment.')

        return Response(
            PaymentSerializer(payment).data,
            status=status.HTTP_200_OK
        )
class SimulatedPaymentConfirmView(APIView):
    permission_classes = [permissions.IsAdminUser]

    @transaction.atomic
    def post(self, request, payment_id):

        # Only allow simulation during development.
        if not settings.DEBUG:
            return Response(
                {"error": "Payment simulation is disabled."},
                status=status.HTTP_404_NOT_FOUND
            )

        try:
            payment = Payment.objects.select_for_update().select_related(
                'trade__listing',
                'trade__purchase_request'
            ).get(id=payment_id)

        except Payment.DoesNotExist:
            return Response(
                {"error": "Payment not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if payment.payment_method != 'SIMULATED':
            return Response(
                {"error": "Only simulated payments can be confirmed here."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if payment.status != 'PENDING':
            return Response(
                {"error": "This payment is not pending."},
                status=status.HTTP_400_BAD_REQUEST
            )

        trade = Trade.objects.select_for_update().get(
            id=payment.trade_id
        )

        if trade.status not in ['MATCHED', 'AWAITING_PAYMENT']:
            return Response(
                {"error": "This trade cannot receive payment."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Verify payment details against the original trade.
        if (
            payment.payer_id != trade.purchase_request.consumer_id
            or payment.recipient_id != trade.listing.prosumer_id
            or payment.amount != trade.total_amount
        ):
            return Response(
                {"error": "Payment details do not match the trade."},
                status=status.HTTP_400_BAD_REQUEST
            )

        payment.status = 'SUCCESSFUL'
        payment.transaction_reference = (
            f"SIM-{payment.id}-{uuid.uuid4().hex[:12].upper()}"
        )
        payment.save()

        trade.status = 'PAID'
        trade.save(update_fields=['status'])

        return Response(
            {
                "message": "Simulated payment confirmed successfully.",
                "payment": PaymentSerializer(payment).data,
                "trade_status": trade.status
            },
            status=status.HTTP_200_OK
        )


class ConnectionTestView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response({
            "message": "SOLX frontend successfully connected to Django backend!"
        })


class DashboardStatsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user

        if user.role == 'PROSUMER':
            listings = EnergyListing.objects.filter(prosumer=user)

            trades = Trade.objects.filter(
                listing__prosumer=user
            )

            completed_trades = trades.filter(status='COMPLETED')

            stats = {
                'role': 'PROSUMER',
                'total_listings': listings.count(),
                'total_energy_listed': listings.aggregate(
                    total=Sum('quantity_kwh')
                )['total'] or 0,
                'available_energy': listings.aggregate(
                    total=Sum('remaining_kwh')
                )['total'] or 0,
                'total_sales': completed_trades.count(),
                'total_sales_value': completed_trades.aggregate(
                    total=Sum('total_amount')
                )['total'] or 0,
            }

        elif user.role == 'CONSUMER':
            requests = PurchaseRequest.objects.filter(consumer=user)

            trades = Trade.objects.filter(
                purchase_request__consumer=user
            )

            completed_trades = trades.filter(status='COMPLETED')

            stats = {
                'role': 'CONSUMER',
                'total_requests': requests.count(),
                'pending_requests': requests.filter(
                    status='PENDING'
                ).count(),
                'total_purchases': completed_trades.count(),
                'total_energy_purchased': completed_trades.aggregate(
                    total=Sum('quantity_kwh')
                )['total'] or 0,
                'total_purchase_value': completed_trades.aggregate(
                    total=Sum('total_amount')
                )['total'] or 0,
            }

        else:
            return Response(
                {'error': 'Unsupported user role'},
                status=403
            )

        return Response(stats)
