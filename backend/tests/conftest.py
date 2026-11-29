"""Hermetic setup: shipped assets only, no Riot keys, no network.

A developer machine may hold backend/data/ (a local dataset, a newer model
and a .key file). Tests pin everything to backend/app/assets/ and a temp
cache so they give the same result there and in CI.
"""
import json
import os
import tempfile

_TMP = tempfile.mkdtemp(prefix="lolimpact-tests-")
os.environ["LOLIMPACT_CACHE_DIR"] = os.path.join(_TMP, "cache")
os.environ["RIOT_API_KEY"] = ""

import pytest  # noqa: E402

from app import analysis, build_index, features, main  # noqa: E402
from app.paths import ASSETS_DIR  # noqa: E402
from app.riot import RiotClient  # noqa: E402

analysis.MODEL_PATH = os.path.join(ASSETS_DIR, "model_v3_full.json")
analysis._model = None
with open(os.path.join(ASSETS_DIR, "ddragon_tags.json"), encoding="utf-8") as f:
    features._tags_cache = json.load(f)
build_index.IDX_PATH = os.path.join(_TMP, "no-index.json")
main.DATA_DIR = os.path.join(_TMP, "no-data")
main.client = RiotClient(keys=[])


@pytest.fixture
def cache_dir():
    return main.CACHE_DIR


ROLES = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"]


def make_match(minutes=21, blue_win=True, gold=None, champ="NoTagChamp"):
    """Synthetic match + timeline in the match-v5 shape that features.py reads.

    gold: optional {participantId: extra gold}, added to every frame from minute 1.
    Participants 1-5 are blue (TOP..UTILITY), 6-10 red. Champions default to a
    name with no Data Dragon tags so only role columns move.
    """
    gold = gold or {}
    participants = []
    for i in range(10):
        pid = i + 1
        blue = pid <= 5
        participants.append({
            "participantId": pid, "teamId": 100 if blue else 200,
            "teamPosition": ROLES[i % 5], "championName": champ,
            "riotIdGameName": f"p{pid}", "win": blue == blue_win,
            "kills": 0, "deaths": 0, "assists": 0,
            "totalDamageDealtToChampions": 1000,
        })
    frames = []
    for m in range(minutes):
        pf = {str(pid): {"totalGold": 500 + 400 * m + (gold.get(pid, 0) if m else 0),
                         "minionsKilled": 7 * m, "jungleMinionsKilled": 0}
              for pid in range(1, 11)}
        frames.append({"participantFrames": pf, "events": []})
    match = {"metadata": {"matchId": "LA2_TEST"},
             "info": {"gameVersion": "16.19.123.4567", "gameDuration": minutes * 60 + 30,
                      "participants": participants}}
    return match, {"info": {"frames": frames}}
