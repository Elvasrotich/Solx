
from django.urls import path

from .views import (
    EnergyListingListCreateView,
    PurchaseRequestListCreateView,
    MatchPurchaseRequestView,
    TradeListView,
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
