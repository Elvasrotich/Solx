from django.contrib import admin
from .models import EnergyListing, PurchaseRequest, Trade


@admin.register(EnergyListing)
class EnergyListingAdmin(admin.ModelAdmin):
    list_display = (
        'prosumer',
        'quantity_kwh',
        'remaining_kwh',
        'reserve_price',
        'expiry_time',
        'status',
    )
    list_filter = ('status',)
    search_fields = ('prosumer__username',)


@admin.register(PurchaseRequest)
class PurchaseRequestAdmin(admin.ModelAdmin):
    list_display = (
        'consumer',
        'quantity_kwh',
        'max_price',
        'status',
        'created_at',
    )
    list_filter = ('status',)
    search_fields = ('consumer__username',)


@admin.register(Trade)
class TradeAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'listing',
        'purchase_request',
        'quantity_kwh',
        'price_per_kwh',
        'total_amount',
        'status',
        'created_at',
    )
    list_filter = ('status',)