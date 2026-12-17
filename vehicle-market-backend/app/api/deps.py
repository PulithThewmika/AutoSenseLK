"""
Dependency injection helpers for FastAPI.
"""

from fastapi import HTTPException, Security, status
from fastapi.security import APIKeyHeader

from app.core.security import verify_api_key

_api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)


def require_api_key(api_key: str | None = Security(_api_key_header)) -> None:
    """Reject the request with 401 unless a valid X-API-Key header is sent."""
    if not verify_api_key(api_key):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid or missing API key")
