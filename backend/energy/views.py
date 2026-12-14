
from django.utils import timezone

from rest_framework import generics, permissions, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.views import APIView
from rest_framework.response import Response

from .models import EnergyListing, PurchaseRequest, Trade
from .serializers import (
    EnergyListingSerializer,
    PurchaseRequestSerializer,
    TradeSerializer,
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

        return Trade.objects.filter(
            purchase_request__consumer=user
        ).order_by('-created_at')

class ConnectionTestView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response({
            "message": "SOLX frontend successfully connected to Django backend!"
        })
