"""LoLImpact — backend FastAPI.

Endpoints:
  GET  /api/health
  GET  /api/profile?riot_id=LP Felix&region=LAS
  GET  /api/match/{region}/{matchId}
  POST /api/draft          {"blue": {role: champ...}, "red": {...}}
  GET  /                     (frontend)
"""
import json
import os
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from . import analysis, build_index, demo, model
from .features import ROLES, champ_tags
from .paths import CACHE_DIR, DATA_DIR
from .riot import PLATFORM, RiotClient, load_json, resolve_riot_id, save_json
FRONTEND = os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "dist")
QUEUE_SOLOQ = 420

app = FastAPI(title="LoLImpact", version="0.1")
client = RiotClient()

# personal stats with per-match bootstrap (same principle as the model)
import random
import statistics


def match_from_cache(match_id):
    # local dataset first, then the cache where fetch_match saves new fetches
    for p in [os.path.join(DATA_DIR, "LAS", sub, f"{match_id}.json")
              for sub in ("matches", "matches_emerald", "draft_matches")] + \
             [os.path.join(CACHE_DIR, "matches", f"{match_id}.json")]:
        m = load_json(p)
        if m:
            return m
    return None


def timeline_from_cache(match_id):
    for p in (os.path.join(DATA_DIR, "LAS", "timelines", f"{match_id}.json"),
              os.path.join(CACHE_DIR, "timelines", f"{match_id}.json")):
        tl = load_json(p)
        if tl:
            return tl
    return None


def fetch_match(match_id, region="LAS"):
    m = match_from_cache(match_id)
    if m is not None:
        return m
    m = client.get(client.url(region, f"/lol/match/v5/matches/{match_id}"))
    if m and m.get("info", {}).get("queueId") == QUEUE_SOLOQ:
        save_json(os.path.join(CACHE_DIR, "matches", f"{match_id}.json"), m)
        return m
    return None


def fetch_timeline(match_id, region="LAS"):
    tl = timeline_from_cache(match_id)
    if tl is not None:
        return tl
    tl = client.get(client.url(region, f"/lol/match/v5/matches/{match_id}/timeline"))
    if tl:
        save_json(os.path.join(CACHE_DIR, "timelines", f"{match_id}.json"), tl)
    return tl


@app.get("/api/health")
def health():
    return {"ok": True, "claves_vivas": len(client.alive),
            "claves_muertas": len(client.dead),
            "modelo": model.model()["version"],
            "demo": demo.info()}


def _match_entry(mid, region, name, patterns):
    m = fetch_match(mid, region)
    if not m:
        return None
    me = next((p for p in m["info"]["participants"]
               if (p.get("riotIdGameName") or "").lower() == name.lower()), None)
    if me is None:
        return None
    entry = {
        "match_id": mid, "champ": me["championName"], "role": me["teamPosition"],
        "win": bool(me["win"]),
        "side": "blue" if me["teamId"] == 100 else "red",
        "kda": [me["kills"], me["deaths"], me["assists"]],
        "duration_min": round(m["info"]["gameDuration"] / 60),
        "patch": ".".join(m["info"]["gameVersion"].split(".")[:2]),
    }
    tl = fetch_timeline(mid, region)
    if tl:
        from .features import match_rows
        from .analysis import winprob_curve
        rows = match_rows(m, tl)
        curve = winprob_curve(rows)
        mine = next((r for r in rows if r["landmark"] == 10), None)
        my_p = None
        if mine:
            my_p = next((p for p in mine["players"]
                         if p["name"].lower() == name.lower()), None)
        entry["curve"] = [{"m": c["landmark"], "p": c["p_blue"]}
                          for c in curve]
        if my_p and mine:
            entry["my_gold_adv_10"] = round(my_p["gold_adv"])
            patterns.append({"win": entry["win"],
                             "gold_adv_10": round(my_p["gold_adv"])})
    return entry


def _profile_events(riot_id, region):
    """Yields progress events; the last one is either 'done' or 'error'."""
    name, _, tag = riot_id.partition("#")
    tag = tag or region
    # without a live key, the demo account is served from the bundled (anonymized) snapshot
    if not client.alive and demo.is_demo(riot_id):
        p = demo.profile()
        if p:
            yield {"type": "done", "profile": p}
            return
    cache_p = os.path.join(CACHE_DIR, f"profile_{name.lower().replace(' ', '')}.json")
    cached = load_json(cache_p)

    # 1) API source (when keys are alive)
    match_ids = []
    puuid = None
    if client.alive:
        puuid, key = resolve_riot_id(client, name, tag)
        if puuid:
            ml = client.get(client.url(
                region, f"/lol/match/v5/matches/by-puuid/{puuid}/ids"
                        f"?queue={QUEUE_SOLOQ}&count=20"), key=key)
            match_ids = ml or []
    # 2) fallback/merge: local index by riot-id
    local_ids = build_index.lookup(name)
    seen = set()
    all_ids = [m for m in (match_ids + local_ids) if not (m in seen or seen.add(m))]

    if not all_ids and cached:
        yield {"type": "done", "profile": {**cached, "degradado": True,
                                           "motivo": "sin claves ni cache nuevo"}}
        return
    if not all_ids:
        yield {"type": "error", "status": 404,
               "detail": "sin datos: ni API viva ni partidas en cache"}
        return

    ids = all_ids[:20]
    yield {"type": "start", "total": len(ids)}
    matches = []
    patterns = []
    for i, mid in enumerate(ids):
        entry = _match_entry(mid, region, name, patterns)
        if entry:
            matches.append(entry)
        yield {"type": "match", "done": i + 1, "total": len(ids), "entry": entry}

    # personal pattern with bootstrap (small n -> wide, honest CI)
    pattern = None
    if len(patterns) >= 6:
        wins = [p["gold_adv_10"] for p in patterns if p["win"]]
        loss = [p["gold_adv_10"] for p in patterns if not p["win"]]
        rng = random.Random(7)

        def boot(vals):
            if not vals:
                return None, None, None
            means = [statistics.fmean(rng.choices(vals, k=len(vals)))
                     for _ in range(1000)]
            means.sort()
            return round(statistics.fmean(vals)), round(means[50]), round(means[949])

        w_mean, w_lo, w_hi = boot(wins)
        l_mean, l_lo, l_hi = boot(loss)
        pattern = {"wins": {"n": len(wins), "mean": w_mean, "lo": w_lo, "hi": w_hi},
                  "losses": {"n": len(loss), "mean": l_mean, "lo": l_lo, "hi": l_hi}}

    out = {"riot_id": riot_id, "puuid": puuid,
           "api_viva": bool(client.alive), "matches": matches, "patron": pattern}
    save_json(cache_p, out)
    yield {"type": "done", "profile": out}


@app.get("/api/profile")
def profile(riot_id: str, region: str = "LAS"):
    for ev in _profile_events(riot_id, region):
        if ev["type"] == "error":
            raise HTTPException(ev["status"], ev["detail"])
        if ev["type"] == "done":
            return ev["profile"]


@app.get("/api/profile/stream")
def profile_stream(riot_id: str, region: str = "LAS"):
    """Same as /api/profile, as NDJSON progress events (one JSON object per line)."""
    lines = (json.dumps(ev, ensure_ascii=False) + "\n" for ev in _profile_events(riot_id, region))
    return StreamingResponse(lines, media_type="application/x-ndjson",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@app.get("/api/match/{region}/{match_id}")
def match_detail(region: str, match_id: str):
    d = demo.match(match_id)
    if d:
        return d
    m = fetch_match(match_id, region)
    if not m:
        raise HTTPException(404, "partida no encontrada ni cacheada")
    tl = fetch_timeline(match_id, region)
    if not tl:
        raise HTTPException(503, "timeline no disponible (claves muertas y sin cache)")
    return analysis.analyze_match(m, tl)


class Draft(BaseModel):
    blue: dict
    red: dict


@app.post("/api/draft")
def draft(d: Draft):
    """What a draft (complete or not) says before the game, minute by minute."""
    entry = lambda side: [{"champ": side[r], "role": r, "tags": champ_tags(side[r])}
                          for r in ROLES if side.get(r)]
    return {"blue": entry(d.blue), "red": entry(d.red), "reading": model.reading(d.blue, d.red)}


def _champ_id_map():
    """championId (int) -> name via Data Dragon, cached."""
    import urllib.request
    p = os.path.join(CACHE_DIR, "champions.json")
    m = load_json(p)
    if m:
        return {int(k): v for k, v in m.items()}  # JSON turns the ids into strings
    v = json.loads(urllib.request.urlopen(
        "https://ddragon.leagueoflegends.com/api/versions.json", timeout=20).read())[0]
    data = json.loads(urllib.request.urlopen(
        f"https://ddragon.leagueoflegends.com/cdn/{v}/data/es_ES/champion.json",
        timeout=20).read())["data"]
    m = {int(c["key"]): c["id"] for c in data.values()}
    save_json(p, m)
    return m


@app.get("/api/live")
def live(riot_id: str, region: str = "LAS"):
    """Game in progress: the draft's reading, with roles inferred from champions and Smite."""
    name, _, tag = riot_id.partition("#")
    if not client.alive and demo.is_demo(riot_id) and demo.live():
        return demo.live()
    if not client.alive:
        raise HTTPException(503, "sin claves API vivas")
    puuid, key = resolve_riot_id(client, name, tag or region)
    if not puuid:
        raise HTTPException(404, "cuenta no encontrada")
    host = PLATFORM.get(region, "la2")
    game = client.get(
        f"https://{host}.api.riotgames.com/lol/spectator/v5/"
        f"active-games/by-summoner/{puuid}", key=key)
    if game is None:
        return {"en_partida": False,
                "mensaje": "No hay partida en curso para esa cuenta."}
    return live_from_game(game, puuid)


def live_from_game(game, puuid):
    """The Live analysis of a spectator-v5 game, seen from the team of `puuid`."""
    idmap = _champ_id_map()
    out = {"en_partida": True, "gameMode": game.get("gameMode"),
           "minutos": round(game.get("gameLength", 0) / 60, 1)}
    me_team = next((p["teamId"] for p in game["participants"] if p["puuid"] == puuid), None)
    out["tu_lado"] = "blue" if me_team == 100 else "red"
    picks = {}
    for side, team in (("blue", 100), ("red", 200)):
        players = [(idmap.get(p["championId"], f"?{p['championId']}"),
                    {p[k] for k in ("spell1Id", "spell2Id") if p.get(k)})
                   for p in game["participants"] if p["teamId"] == team][:5]
        roles = model.infer_roles(players)
        picks[side] = {roles[c]: c for c, _ in players}
        out[side] = [{"champ": picks[side][r], "role": r, "tags": champ_tags(picks[side][r])}
                     for r in ROLES if r in picks[side]]
    out["reading"] = model.reading(picks["blue"], picks["red"])
    return out


# built frontend (cd frontend && npm run build); for development use `npm run dev`
if os.path.isdir(os.path.join(FRONTEND, "assets")):
    app.mount("/assets", StaticFiles(directory=os.path.join(FRONTEND, "assets")), name="assets")


@app.get("/favicon.svg")
def favicon():
    return FileResponse(os.path.join(FRONTEND, "favicon.svg"))


@app.get("/")
def index():
    p = os.path.join(FRONTEND, "index.html")
    if not os.path.exists(p):
        raise HTTPException(503, "frontend not built: cd frontend && npm install && npm run build")
    return FileResponse(p)
