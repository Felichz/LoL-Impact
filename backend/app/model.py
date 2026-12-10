"""The v4 model (see train_final.py), served with NumPy only.

Win-chance points are measured from an even game: 100 * (sigmoid(x) - 0.5).
"""
import itertools
import json
import math
import os

import numpy as np

from .features import ROLES
from .paths import ASSETS_DIR

MODEL_PATH = os.path.join(ASSETS_DIR, "model_v4.json")
COV_PATH = os.path.join(ASSETS_DIR, "model_v4_cov.npz")
KILL_K = 0.6             # a kill in lane: +300 for the killer, -300 for the victim
SMITE = 11
# summoner spells that point to a role, as log odds: {spell: {role: odds}}
SPELLS = {21: {"BOTTOM": 2}, 7: {"BOTTOM": 1, "UTILITY": 1}, 14: {"BOTTOM": -2}, 12: {"TOP": 1.5, "BOTTOM": -2}}
MIN_GAMES = 300          # to say how a champion's lane usually goes
Z = 1.96

_model = None
_minutes = {}


def sigmoid(x):
    return 1.0 / (1.0 + math.exp(-max(min(x, 30), -30)))


def points(x):
    return 100 * (sigmoid(x) - 0.5)


def model():
    global _model
    if _model is None:
        with open(MODEL_PATH, encoding="utf-8") as f:
            _model = json.load(f)
        _model["index"] = {c.lower(): i for i, c in enumerate(_model["champs"])}
    return _model


def champ_index(champ):
    """Position in the model, or None for a champion it never saw."""
    return model()["index"].get((champ or "").lower())


class Minute:
    """One landmark's coefficients; a vector over them gives a logit and its standard error."""

    def __init__(self, m):
        L = model()["landmarks"][str(m)]
        self.m, self.L = m, L
        self.n = n = len(model()["champs"])
        self.b = np.r_[L["intercept"], L["role"], L["strength"], L["slope"]]
        size = len(self.b)
        with np.load(COV_PATH) as z:
            tri = z[f"v{m}"].astype(float) / 1000
        V = np.zeros((size, size))
        V[np.triu_indices(size)] = tri
        self.V = V + np.triu(V, 1).T
        self.tau_s, self.tau_u = L["tau"]
        self.k_team = float(np.dot(L["role"], L["lead_mix"]))
        # columns
        self.role = lambda r: 1 + r
        self.s = lambda i: 6 + i
        self.u = lambda i: 6 + n + i

    def read(self, x, extra_var=0.0):
        """(logit, standard error) of a sparse vector {column: value}."""
        idx = list(x)
        v = np.array([x[i] for i in idx], dtype=float)
        var = float(v @ self.V[np.ix_(idx, idx)] @ v) + extra_var
        return float(v @ self.b[idx]), math.sqrt(max(var, 0.0))


def minute(m):
    if m not in _minutes:
        _minutes[m] = Minute(m)
    return _minutes[m]


def minutes():
    return sorted(int(k) for k in model()["landmarks"])


def add(x, col, v):
    x[col] = x.get(col, 0.0) + v


def strength_vector(M, picks):
    """picks: [(sign, champ)]. Returns (vector, variance of the champions the model never saw)."""
    x, extra = {}, 0.0
    for sign, champ in picks:
        i = champ_index(champ)
        if i is None:
            extra += M.tau_s ** 2
        else:
            add(x, M.s(i), sign)
    return x, extra


def lane_vector(M, r, blue, red, ga, gb):
    """Lane `r` with the two champions' gold leads (k) over the ten-player mean."""
    x, extra, mean = {M.role(r): ga - gb}, 0.0, M.L["role_mean"][r]
    for sign, champ, g in ((1, blue, ga), (-1, red, gb)):
        i = champ_index(champ)
        if i is None:
            extra += (M.tau_u * (g - mean)) ** 2
        else:
            add(x, M.u(i), sign * (g - mean))
    return x, extra


def slope_vector(M, r, blue, red):
    """Logit per 1,000 gold of lane lead, half of it on each champion."""
    x, extra = {M.role(r): 1.0}, 0.0
    for champ in (blue, red):
        i = champ_index(champ)
        if i is None:
            extra += (M.tau_u / 2) ** 2
        else:
            add(x, M.u(i), 0.5)
    return x, extra


def effect(logit, se):
    """Win-chance points of a logit, with its 95% range."""
    lo, hi = logit - Z * se, logit + Z * se
    return {"pp": round(points(logit), 1), "lo": round(points(lo), 1), "hi": round(points(hi), 1),
            "identificado": bool(abs(logit) > Z * se)}


def lane_spread(M, r, blue, red):
    """Standard deviation (k) of this matchup's gold lead."""
    ls = [M.L["lane_ls"][r][i] for i in (champ_index(blue), champ_index(red)) if i is not None]
    return M.L["lane_sd"][r] * math.exp(sum(ls) / 2)


def champ_reading(M, champ, role):
    """How strong a champion is at equal gold, and how its lane usually goes."""
    r, i = ROLES.index(role), champ_index(champ)
    out = {"champ": champ, "role": role, "lead": None, "vol": None}
    if i is None:
        return {**out, **effect(0.0, M.tau_s)}
    out.update(effect(*M.read({M.s(i): 1.0})))
    if model()["role_games"][i][r] >= MIN_GAMES:
        mu, se = M.L["lane_mu"][r][i], M.L["lane_mu_se"][r][i]
        out["vol"] = round(math.exp(M.L["lane_ls"][r][i] / 2), 2)
        if abs(mu) > Z * se:
            out["lead"] = round(mu * 1000)
    return out


def reading(blue, red):
    """What a draft says before the game, per minute. blue/red: {role: champ}, possibly partial."""
    both = [r for r in ROLES if blue.get(r) and red.get(r)]
    out = []
    for m in minutes():
        M = minute(m)
        row = {"m": m, "even": None, "lanes": [],
               "blue": [champ_reading(M, blue[r], r) for r in ROLES if blue.get(r)],
               "red": [champ_reading(M, red[r], r) for r in ROLES if red.get(r)]}
        if len(both) == 5:
            x, extra = strength_vector(M, [(1, blue[r]) for r in ROLES] + [(-1, red[r]) for r in ROLES])
            x[0] = 1.0
            logit, se = M.read(x, extra)
            row["even"] = {"p": sigmoid(logit), "lo": sigmoid(logit - Z * se), "hi": sigmoid(logit + Z * se),
                           # team gold lead (k) that brings blue to 50%: positive when blue needs it
                           "gold_k": round(-logit / M.k_team, 2)}
        vecs = []
        for role in both:
            r = ROLES.index(role)
            x, extra = slope_vector(M, r, blue[role], red[role])
            sd = lane_spread(M, r, blue[role], red[role])
            slope, se = M.read(x, extra)
            e = effect(slope * sd, se * sd)
            vecs.append((x, sd))
            row["lanes"].append({"role": role, "blue": blue[role], "red": red[role], "lead_k": round(sd, 2),
                                 "kill": round(points(slope * KILL_K), 1), **e})
        if len(both) == 5:
            for lane, t in zip(row["lanes"], _top(M, vecs)):
                lane["top"] = t
        out.append(row)
    return out


def _top(M, vecs):
    """Chance that each lane is the one that moves the game the most, given the model's own doubt."""
    cols = sorted({c for x, _ in vecs for c in x})
    at = {c: j for j, c in enumerate(cols)}
    A = np.zeros((len(vecs), len(cols)))
    for k, (x, sd) in enumerate(vecs):
        for c, v in x.items():
            A[k, at[c]] = v * sd
    mean, cov = A @ M.b[cols], A @ M.V[np.ix_(cols, cols)] @ A.T
    draws = np.random.default_rng(7).multivariate_normal(mean, cov, size=4000)
    return [round(float(v), 2) for v in np.bincount(draws.argmax(1), minlength=len(vecs)) / len(draws)]


def infer_roles(players):
    """Most likely role of each of a team's five players: [(champ, {spell ids})] -> {champ: role}."""
    cost = []
    for champ, spells in players:
        i = champ_index(champ)
        n = np.array(model()["role_games"][i], float) + 0.5 if i is not None else np.ones(5)
        p = np.log(n / n.sum())
        p[ROLES.index("JUNGLE")] += 8 if SMITE in spells else -8 if spells else 0
        for spell in spells:
            for role, v in SPELLS.get(spell, {}).items():
                p[ROLES.index(role)] += v
        cost.append(p)
    best = max(itertools.permutations(range(5), len(players)),
               key=lambda perm: sum(cost[k][r] for k, r in enumerate(perm)))
    return {champ: ROLES[r] for (champ, _), r in zip(players, best)}
