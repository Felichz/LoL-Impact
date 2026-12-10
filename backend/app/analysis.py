"""Match analysis served with the v4 model (model.py).

- Win-probability curve per landmark with an uncertainty band (delta method), split into
  what the draft was worth at equal gold and what each lane's gold lead added.
- Descriptive gold percentiles by role/landmark (dataset reference).
"""
import json
import os

import numpy as np

from . import model
from .features import ROLES
from .paths import ASSETS_DIR

# gold_adv quantiles by (role, landmark); regenerated with `python -m app.build_assets`
REF_PATH = os.path.join(ASSETS_DIR, "gold_quantiles.json")
_PROBS = None

_ref = None


def reference():
    """Distribution of gold_adv by (role, landmark), summarized as quantiles."""
    global _ref, _PROBS
    if _ref is None:
        raw = json.load(open(REF_PATH, encoding="utf-8"))
        _ref = {}
        for k, v in raw.items():
            role, lm = k.split(":")
            _ref[(role, int(lm))] = (v["n"], np.asarray(v["q"], dtype=float))
        _PROBS = np.linspace(0, 100, len(next(iter(_ref.values()))[1]))
    return _ref


def percentile(role, landmark, gold_adv):
    ref = reference().get((role, landmark))
    if ref is None or ref[0] < 50:
        return None
    return float(np.interp(gold_adv, ref[1], _PROBS))


def winprob_curve(landmark_rows):
    """Per minute: win chance of blue with its 95% range, the draft's part and each lane's part."""
    out = []
    for row in landmark_rows:
        m = row["landmark"]
        if m not in model.minutes():
            continue
        M = model.minute(m)
        by = {(p["side"], p["role"]): p for p in row["players"]}
        lanes = {}
        draft, extra = model.strength_vector(
            M, [(1 if p["side"] == "blue" else -1, p["champ"]) for p in row["players"]])
        draft[0] = 1.0
        x, total_extra = dict(draft), extra
        for r, role in enumerate(ROLES):
            a, b = by.get(("blue", role)), by.get(("red", role))
            if not (a and b):
                continue
            ga, gb = a["gold_adv"] / 1000.0, b["gold_adv"] / 1000.0
            lx, le = model.lane_vector(M, r, a["champ"], b["champ"], ga, gb)
            lanes[role] = (lx, le, ga - gb)
            total_extra += le
            for c, v in lx.items():
                model.add(x, c, v)
        logit, se = M.read(x, total_extra)
        out.append({
            "landmark": m, "p_blue": model.sigmoid(logit),
            "lo": model.sigmoid(logit - model.Z * se), "hi": model.sigmoid(logit + model.Z * se),
            "confidence": M.L["accuracy_test"],
            "draft": model.effect(*M.read(draft, extra)),
            "contribs": [{"rol": role, **model.effect(*M.read(lx, le)), "val_k": round(v, 2)}
                         for role, (lx, le, v) in lanes.items()],
        })
    return out


def analyze_match(match, tl):
    from .features import match_rows
    rows = match_rows(match, tl)
    curve = winprob_curve(rows)
    players_out = []
    for row in rows:
        lm = row["landmark"]
        for p in row["players"]:
            players_out.append({
                "landmark": lm, "name": p["name"], "champ": p["champ"],
                "role": p["role"], "side": p["side"],
                "gold_adv": round(p["gold_adv"]), "cs_adv": round(p["cs_adv"]),
                "kills": p["kills"], "deaths": p["deaths"],
                "pct": percentile(p["role"], lm, p["gold_adv"]),
                "tags": p["tags"],
            })
    info = match["info"]
    return {
        "match_id": match["metadata"]["matchId"],
        "patch": rows[0]["patch"] if rows else "",
        "duration_min": round(info["gameDuration"] / 60),
        "blue_win": rows[0]["blue_win"] if rows else None,
        "curve": curve,
        "players": players_out,
        "final": [{"name": p.get("riotIdGameName") or "?", "champ": p["championName"],
                   "kda": [p["kills"], p["deaths"], p["assists"]],
                   "side": "blue" if p["teamId"] == 100 else "red",
                   "win": bool(p["win"]),
                   "damage": p["totalDamageDealtToChampions"]}
                  for p in info["participants"]],
    }
