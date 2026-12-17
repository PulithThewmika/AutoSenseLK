"""
Security helpers — API key validation.
"""

import secrets

from app.core.config import settings


def verify_api_key(api_key: str | None) -> bool:
    """Constant-time API key check. Fails closed when API_KEY is not configured."""
    if not settings.API_KEY or not api_key:
        return False
    return secrets.compare_digest(api_key.encode(), settings.API_KEY.encode())
