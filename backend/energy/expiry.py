
from django.utils import timezone
from .models import EnergyListing


def expire_old_listings():
    """
    Mark available energy listings as expired
    when their expiry time has passed.
    """

    current_time = timezone.now()

    expired_listings = EnergyListing.objects.filter(
        status__in=['AVAILABLE', 'PARTIALLY_SOLD'],
        expiry_time__lte=current_time
    )

    count = expired_listings.update(status='EXPIRED')

    return count
