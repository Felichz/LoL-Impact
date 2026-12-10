"""Builds the bundled demo snapshot (assets/demo) from a cache filled with a live key.

    RIOT_API_KEY=... LOLIMPACT_CACHE_DIR=/tmp/demo python -m app.build_demo "LP Felix#LAS" 2026-12-06

Fetches (or reuses) the account's latest ranked games, runs the same analysis the API serves,
and removes every other player's Riot ID. If the cache holds `live_game.json`
({"game": spectator-v5 game, "puuid": viewer}), it also stores that game's Live analysis
(champions only, no names). Without a live key it rebuilds the current snapshot with the current
model, from the games in the cache.
"""
import json
import os
import shutil
import sys

from . import analysis, demo, main
from .features import match_rows
from .paths import ASSETS_DIR, CACHE_DIR
from .riot import load_json

OUT = os.path.join(ASSETS_DIR, "demo")


def anonymize(detail, keep):
    keep = keep.lower()
    for group in ("players", "final"):
        for p in detail.get(group, []):
            if (p.get("name") or "").lower() != keep:
                p["name"] = ""
    return detail


def write(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))


def build(riot_id, captured):
    name = riot_id.partition("#")[0]
    prof = None
    if main.client.alive:
        for ev in main._profile_events(riot_id, "LAS"):
            if ev["type"] == "done":
                prof = ev["profile"]
            elif ev["type"] == "error":
                raise SystemExit(ev["detail"])
    else:  # no key: the same games again, read by the current model
        prof = demo.profile()
        for e in prof["matches"]:
            m, tl = main.match_from_cache(e["match_id"]), main.timeline_from_cache(e["match_id"])
            if not (m and tl):
                raise SystemExit(f"{e['match_id']} is not in the cache")
            e["curve"] = [{"m": c["landmark"], "p": c["p_blue"]}
                          for c in analysis.winprob_curve(match_rows(m, tl))]
    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    kept = []
    for e in prof["matches"]:
        m, tl = main.match_from_cache(e["match_id"]), main.timeline_from_cache(e["match_id"])
        if not (m and tl):
            continue
        write(os.path.join(OUT, "matches", f"{e['match_id']}.json"),
              anonymize(analysis.analyze_match(m, tl), name))
        kept.append(e)
    write(os.path.join(OUT, "profile.json"),
          {**prof, "matches": kept, "puuid": None, "api_viva": False,
           "demo": True, "captured": captured})
    lg = load_json(os.path.join(CACHE_DIR, "live_game.json"))
    if lg:
        live = main.live_from_game(lg["game"], lg["puuid"])
        write(os.path.join(OUT, "live.json"), {**live, "demo": True, "captured": captured})
    write(os.path.join(OUT, "meta.json"),
          {"riot_id": riot_id, "region": "LAS", "captured": captured,
           "games": len(kept), "live": bool(lg)})
    print(f"demo: {len(kept)} games, live={'yes' if lg else 'no'} -> {OUT}")


if __name__ == "__main__":
    build(sys.argv[1] if len(sys.argv) > 1 else "LP Felix#LAS",
          sys.argv[2] if len(sys.argv) > 2 else "")
