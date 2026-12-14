
from decimal import Decimal

from django.db import transaction
from django.db.models import Sum
from django.utils import timezone

from .models import EnergyListing, PurchaseRequest, Trade
from .expiry import expire_old_listings


# Temporary development tariff values
RETAIL_TARIFF = Decimal('25.00')
EXPORT_CREDIT_RATE = Decimal('10.00')


def calculate_mmr():
    """Calculate the Market Matching Rate."""
    return (
        RETAIL_TARIFF + EXPORT_CREDIT_RATE
    ) / Decimal('2')


@transaction.atomic
def match_purchase_request(purchase_request_id):

    # Expire old listings before matching
    expire_old_listings()

    # Lock the purchase request during matching
    purchase_request = (
        PurchaseRequest.objects
        .select_for_update()
        .get(id=purchase_request_id)
    )

    if purchase_request.status not in [
        'PENDING',
        'PARTIALLY_FULFILLED'
    ]:
        return []

    # Calculate MMR
    mmr = calculate_mmr()

    # Do not trade above the buyer's maximum price
    if mmr > purchase_request.max_price:
        return []

    # Calculate quantity already allocated to active trades
    already_matched = (
        Trade.objects
        .filter(purchase_request=purchase_request)
        .exclude(status='CANCELLED')
        .aggregate(total=Sum('quantity_kwh'))['total']
        or Decimal('0.00')
    )

    remaining_request = (
        purchase_request.quantity_kwh - already_matched
    )

    if remaining_request <= 0:
        return []

    created_trades = []

    # Find suitable available listings
    listings = (
        EnergyListing.objects
        .select_for_update()
        .filter(
            status__in=['AVAILABLE', 'PARTIALLY_SOLD'],
            expiry_time__gt=timezone.now(),
            remaining_kwh__gt=0,
            reserve_price__lte=mmr
        )
        .exclude(prosumer=purchase_request.consumer)
        .order_by('reserve_price', 'created_at')
    )

    for listing in listings:

        if remaining_request <= 0:
            break

        matched_quantity = min(
            remaining_request,
            listing.remaining_kwh
        )

        agreed_price = mmr
        total_amount = matched_quantity * agreed_price

        trade = Trade.objects.create(
            listing=listing,
            purchase_request=purchase_request,
            quantity_kwh=matched_quantity,
            price_per_kwh=agreed_price,
            total_amount=total_amount,
            status='AWAITING_PAYMENT'
        )

        # Reserve the matched energy
        listing.remaining_kwh -= matched_quantity

        if listing.remaining_kwh == 0:
            listing.status = 'SOLD'
        else:
            listing.status = 'PARTIALLY_SOLD'

        listing.save(
            update_fields=['remaining_kwh', 'status']
        )

        remaining_request -= matched_quantity
        created_trades.append(trade)

    # Update purchase request status
    if remaining_request == 0:
        purchase_request.status = 'FULFILLED'
    elif remaining_request < purchase_request.quantity_kwh:
        purchase_request.status = 'PARTIALLY_FULFILLED'

    purchase_request.save(update_fields=['status'])

    return created_trades
