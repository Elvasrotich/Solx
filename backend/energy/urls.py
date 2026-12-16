
from django.urls import path

from .views import (
    EnergyListingListCreateView,
    PurchaseRequestListCreateView,
    MatchPurchaseRequestView,
    TradeListView,
    PaymentInitiateView,
    PaymentDetailsView,
    SimulatedPaymentConfirmView,
    ConnectionTestView,
    DashboardStatsView,
)

urlpatterns = [
    path(
        'listings/',
        EnergyListingListCreateView.as_view(),
        name='energy-listings'
    ),
    path(
        'requests/',
        PurchaseRequestListCreateView.as_view(),
        name='purchase-requests'
    ),
    path(
        'requests/<int:request_id>/match/',
        MatchPurchaseRequestView.as_view(),
        name='match-purchase-request'
    ),
    path(
        'trades/',
        TradeListView.as_view(),
        name='trade-list'
    ),
    path(
        'payments/<int:trade_id>/',
        PaymentInitiateView.as_view(),
        name='payment-initiate'
    ),
    path(
        'payments/<int:payment_id>/details/',
        PaymentDetailsView.as_view(),
        name='payment-details'
    ),
    path(
        'payments/<int:payment_id>/confirm/',
        SimulatedPaymentConfirmView.as_view(),
        name='simulated-payment-confirm'
    ),
    path(
        'dashboard-stats/',
        DashboardStatsView.as_view(),
        name='dashboard-stats'
    ),
    path(
        'connection-test/',
        ConnectionTestView.as_view(),
        name='connection-test'
    ),
]
