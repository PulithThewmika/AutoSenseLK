from app.core.config import settings
from app.core.security import verify_api_key


def test_verify_api_key(monkeypatch):
    monkeypatch.setattr(settings, "API_KEY", "right-key")
    assert verify_api_key("right-key")
    assert not verify_api_key("wrong-key")
    assert not verify_api_key(None)
    monkeypatch.setattr(settings, "API_KEY", "")
    assert not verify_api_key("")  # unset key must lock admin endpoints, not open them


async def test_scrape_trigger_requires_api_key(async_client):
    for path in ("/api/v1/scrape/trigger", "/api/v1/scrape/trigger/brand/toyota", "/api/v1/scrape/trigger/pipeline"):
        assert (await async_client.post(path)).status_code == 401
        assert (await async_client.post(path, headers={"X-API-Key": "wrong"})).status_code == 401


async def test_search_treats_regex_chars_literally(async_client):
    # Unescaped, "(" is an invalid regex and Mongo errors -> 500
    r = await async_client.get("/api/v1/search/", params={"q": "(.*"})
    assert r.status_code == 200
    assert r.json()["total"] == 0
