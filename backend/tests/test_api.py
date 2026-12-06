import json
import os

import pytest
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_without_keys():
    r = client.get("/api/health")
    assert r.status_code == 200
    body = r.json()
    assert {k: body[k] for k in ("ok", "claves_vivas", "claves_muertas", "modelo")} == {
        "ok": True, "claves_vivas": 0, "claves_muertas": 0, "modelo": "v3-full"}
    assert body["demo"]["riot_id"] == "LP Felix#LAS"


def test_draft_garen_vs_darius():
    r = client.post("/api/draft", json={"blue": {"TOP": "Garen"}, "red": {"TOP": "Darius"}})
    assert r.status_code == 200
    body = r.json()
    assert len(body["blue"]) == 1 and len(body["red"]) == 1
    for side, champ in (("blue", "Garen"), ("red", "Darius")):
        c = body[side][0]
        assert c["champ"] == champ and c["role"] == "TOP"
        assert sorted(c["tags"]) == ["Fighter", "Tank"]
        # minute-10 model: role slope plus the Fighter and Tank adjustments, x25
        assert c["pp_por_1000g"] == 10.9
        assert c["se"] > 0
        assert c["identificado"] == (abs(c["pp_por_1000g"]) > 1.96 * c["se"])
    assert set(body["tags_identificables"]) <= {
        "Tank", "Fighter", "Mage", "Assassin", "Marksman", "Support"}


def test_draft_keeps_role_order_and_skips_empty_roles():
    r = client.post("/api/draft", json={
        "blue": {"UTILITY": "Lulu", "TOP": "Garen", "MIDDLE": ""},
        "red": {}})
    body = r.json()
    assert [c["role"] for c in body["blue"]] == ["TOP", "UTILITY"]
    assert body["red"] == []


def test_draft_rejects_missing_team():
    assert client.post("/api/draft", json={"blue": {}}).status_code == 422


def test_profile_without_keys_or_cache_is_404():
    r = client.get("/api/profile", params={"riot_id": "Nobody#LAS"})
    assert r.status_code == 404
    assert r.json()["detail"] == "sin datos: ni API viva ni partidas en cache"


def test_profile_stream_ends_with_error_event():
    r = client.get("/api/profile/stream", params={"riot_id": "Nobody#LAS"})
    assert r.status_code == 200
    events = [json.loads(line) for line in r.text.splitlines() if line]
    assert events == [{"type": "error", "status": 404,
                       "detail": "sin datos: ni API viva ni partidas en cache"}]


def test_profile_falls_back_to_cached_profile(cache_dir):
    os.makedirs(cache_dir, exist_ok=True)
    with open(os.path.join(cache_dir, "profile_cachedone.json"), "w", encoding="utf-8") as f:
        json.dump({"riot_id": "Cached One#LAS", "matches": []}, f)
    r = client.get("/api/profile", params={"riot_id": "Cached One#LAS"})
    assert r.status_code == 200
    assert r.json()["degradado"] is True


def test_live_without_keys_is_503():
    r = client.get("/api/live", params={"riot_id": "Nobody#LAS"})
    assert r.status_code == 503


def test_match_not_cached_is_404():
    r = client.get("/api/match/LAS/LA2_0")
    assert r.status_code == 404
