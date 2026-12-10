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
        "ok": True, "claves_vivas": 0, "claves_muertas": 0, "modelo": "v4"}
    assert body["demo"]["riot_id"] == "LP Felix#LAS"


JAX_TEAM = {"TOP": "Jax", "JUNGLE": "Vi", "MIDDLE": "Akali", "BOTTOM": "Xayah", "UTILITY": "Soraka"}
DARIUS_TEAM = {"TOP": "Darius", "JUNGLE": "Viego", "MIDDLE": "Galio", "BOTTOM": "Samira", "UTILITY": "Pyke"}


def test_full_draft_reads_every_minute():
    r = client.post("/api/draft", json={"blue": JAX_TEAM, "red": DARIUS_TEAM})
    assert r.status_code == 200
    body = r.json()
    assert [x["champ"] for x in body["red"]] == list(DARIUS_TEAM.values())
    assert [x["m"] for x in body["reading"]] == [8, 10, 12, 15, 18, 20]
    for x in body["reading"]:
        assert 0 < x["even"]["lo"] < x["even"]["p"] < x["even"]["hi"] < 1
        # a side the draft favors can give gold away and still be even
        assert (x["even"]["p"] > 0.5) == (x["even"]["gold_k"] < 0)
        assert len(x["lanes"]) == 5 and abs(sum(l["top"] for l in x["lanes"]) - 1) < 0.03
        for l in x["lanes"]:
            assert l["lo"] < l["pp"] < l["hi"]
        assert max(x["lanes"], key=lambda l: l["pp"])["role"] == "BOTTOM"


def test_draft_mirrors_when_the_sides_swap():
    read = lambda b, r: client.post("/api/draft", json={"blue": b, "red": r}).json()["reading"][3]
    x, y = read(JAX_TEAM, DARIUS_TEAM), read(DARIUS_TEAM, JAX_TEAM)
    for a, b in zip(x["lanes"], y["lanes"]):
        assert abs(a["pp"] - b["pp"]) < 0.05
    assert x["red"] == y["blue"]


def test_partial_draft_keeps_role_order_and_reads_only_full_lanes():
    r = client.post("/api/draft", json={
        "blue": {"UTILITY": "Lulu", "TOP": "Garen", "MIDDLE": ""}, "red": {"TOP": "Darius"}})
    body = r.json()
    assert [c["role"] for c in body["blue"]] == ["TOP", "UTILITY"]
    x = body["reading"][0]
    assert x["even"] is None
    assert [l["role"] for l in x["lanes"]] == ["TOP"]


def test_a_champion_the_model_never_saw_reads_as_average():
    r = client.post("/api/draft", json={"blue": {"TOP": "BrandNew"}, "red": {"TOP": "Darius"}})
    c = r.json()["reading"][0]["blue"][0]
    assert c["pp"] == 0 and c["lo"] < 0 < c["hi"] and not c["identificado"]
    assert c["lead"] is None and c["vol"] is None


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
