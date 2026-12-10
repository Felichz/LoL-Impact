"""The bundled demo snapshot: served without keys, anonymized, consistent."""
import json

from fastapi.testclient import TestClient

from app import demo
from app.main import app

client = TestClient(app)
META = demo.info()


def test_demo_profile_is_served_without_keys():
    r = client.get("/api/profile", params={"riot_id": "lp felix#las"})
    assert r.status_code == 200
    p = r.json()
    assert p["demo"] is True and p["captured"] == META["captured"]
    assert len(p["matches"]) == META["games"] > 0
    assert all(m.get("curve") for m in p["matches"])


def test_demo_stream_ends_with_done():
    r = client.get("/api/profile/stream", params={"riot_id": "LP Felix#LAS"})
    events = [json.loads(line) for line in r.text.splitlines() if line]
    assert events[-1]["type"] == "done" and events[-1]["profile"]["demo"] is True


def test_every_demo_match_has_a_detail_and_only_the_author_is_named():
    for m in demo.profile()["matches"]:
        r = client.get(f"/api/match/LAS/{m['match_id']}")
        assert r.status_code == 200
        d = r.json()
        named = {p["name"] for p in d["players"] + d["final"] if p["name"]}
        assert named == {"LP Felix"}


def test_demo_live_game():
    r = client.get("/api/live", params={"riot_id": "LP Felix#LAS"})
    assert r.status_code == 200
    g = r.json()
    assert g["en_partida"] and g["demo"]
    assert len(g["blue"]) == len(g["red"]) == 5
    assert sorted(x["role"] for x in g["blue"]) == ["BOTTOM", "JUNGLE", "MIDDLE", "TOP", "UTILITY"]
    assert all(len(x["lanes"]) == 5 for x in g["reading"])


def test_demo_needs_its_own_tag():
    assert demo.is_demo("LP Felix#LAS") and demo.is_demo("lpfelix") and demo.is_demo("LPFelix#las")
    assert not demo.is_demo("LP Felix#EUW")
    r = client.get("/api/profile", params={"riot_id": "LP Felix#EUW"})
    assert r.status_code != 200 or not r.json().get("demo")


def test_match_ids_cannot_escape_the_demo_folder():
    assert demo.match("../meta") is None
