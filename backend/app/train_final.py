"""Trains the serving model (v4): one hierarchical logistic model per landmark minute.

    logit P(blue wins) = b0 + sum over the ten players of  side * (s[champ] + (b[role] + u[champ]) * gold)

- `gold` is the player's gold lead over the ten-player mean, in thousands, centered by role.
- `b` (5 role slopes) has a flat prior. `s` (how strong a champion is at equal gold) and `u` (how much
  more or less its gold is worth) have zero-mean normal priors whose variances are estimated from the
  data (empirical Bayes), so a champion with few games stays close to the average.

It also fits, per role, how far apart the two lane opponents end up in gold (average lead and spread by
champion), which says which lanes can swing and who tends to get ahead.

Usage: python -m app.train_final   (from backend/, needs the local dataset and pandas)
"""
import hashlib
import json
import os

import numpy as np
import pandas as pd

from .features import LANDMARKS, ROLES
from .paths import ASSETS_DIR, DATA_DIR

LAS = os.path.join(DATA_DIR, "LAS")
FILES = ["snowball_features_emerald.csv", "snowball_features.csv"]
SEASON = "16."
MIN_EMERALD = 8          # players of the ten known to be Emerald or higher
TEST = 0.15              # the latest games, by match ID
SIGN = np.r_[np.ones(5), -np.ones(5)]
LS_VAR = 0.02            # prior variance of a champion's log spread


def load():
    use = ["match_id", "patch", "blue_win", "side", "champ", "role", "landmark", "gold_adv"]
    frames, seen = [], set()
    for f in FILES:
        d = pd.read_csv(os.path.join(LAS, f), usecols=use, dtype={"patch": str})
        d = d[~d["match_id"].isin(seen)]
        seen |= set(d["match_id"])
        frames.append(d)
    d = pd.concat(frames, ignore_index=True)
    elo = {}
    for f in ("elo_tags.json", "elo_tags_emerald.json"):
        with open(os.path.join(LAS, f), encoding="utf-8") as fh:
            elo.update(json.load(fh))
    em = d["match_id"].map(lambda m: (elo.get(m) or {}).get("emerald_plus", -1))
    d = d[(em >= MIN_EMERALD) & d["patch"].str.startswith(SEASON) & d["role"].isin(ROLES)].copy()
    d["k"] = d["side"].map({"blue": 0, "red": 5}) + d["role"].map({r: i for i, r in enumerate(ROLES)})
    d = d.drop_duplicates(["match_id", "landmark", "k"])
    n = d.groupby(["match_id", "landmark"])["k"].transform("size")
    return d[n == 10]


def at_minute(d, m, champs):
    g = d[d["landmark"] == m].sort_values(["match_id", "k"], kind="stable")
    n = len(g) // 10
    wide = lambda v: np.asarray(v).reshape(n, 10)
    c = wide(g["champ"].map({c: i for i, c in enumerate(champs)}))
    gold = wide(g["gold_adv"].to_numpy(float)) / 1000
    y = wide(g["blue_win"].to_numpy(float))[:, 0]
    order = np.argsort(wide(g["match_id"])[:, 0].astype("U20"), kind="stable")
    return c[order], gold[order], y[order]


def design(c, gold, mean, n_champ):
    """Columns: intercept, 5 role slopes, champion strength, champion slope."""
    n = len(c)
    rows = np.arange(n)
    X = np.zeros((n, 6 + 2 * n_champ))
    X[:, 0] = 1
    X[:, 1:6] = gold[:, :5] - gold[:, 5:]
    for k in range(10):
        np.add.at(X, (rows, 6 + c[:, k]), SIGN[k])
        np.add.at(X, (rows, 6 + n_champ + c[:, k]), SIGN[k] * (gold[:, k] - mean[k % 5]))
    return X


def fit(X, y, n_champ, tau=None, rounds=40):
    """Laplace fit; the two prior variances by MacKay updates (fixed if `tau` is given)."""
    blocks = [slice(6, 6 + n_champ), slice(6 + n_champ, 6 + 2 * n_champ)]
    t2 = list(tau) if tau else [0.15 ** 2, 0.07 ** 2]
    b = np.zeros(X.shape[1])
    for _ in range(1 if tau else rounds):
        lam = np.full(X.shape[1], 1e-2)
        for q, t in zip(blocks, t2):
            lam[q] = 1 / t
        for _ in range(25):
            p = 1 / (1 + np.exp(-(X @ b)))
            H = (X * (p * (1 - p))[:, None]).T @ X
            H[np.diag_indices_from(H)] += lam
            step = np.linalg.solve(H, X.T @ (y - p) - lam * b)
            b += step
            if np.abs(step).max() < 1e-6:
                break
        V = np.linalg.inv(H)
        new = []
        for q, t in zip(blocks, t2):
            dof = n_champ - np.trace(V[q, q]) / t
            new.append(max(float(b[q] @ b[q]) / max(dof, 1e-9), 1e-8))
        moved = max(abs(np.log(a / o)) for a, o in zip(new, t2))
        if tau:
            break
        t2 = new
        if moved < 1e-2:
            break
    return b, V, t2


def lanes(c, gold, n_champ):
    """Per role: spread of the lane gold lead (k), champions' average lead (k) and log spread."""
    n, out = len(c), []
    rows = np.arange(n)
    for r in range(5):
        d = gold[:, r] - gold[:, r + 5]
        X = np.zeros((n, n_champ))
        np.add.at(X, (rows, c[:, r]), 1)
        np.add.at(X, (rows, c[:, r + 5]), -1)
        s2, t2 = d.var(), 0.1
        XX, Xd = X.T @ X, X.T @ d
        for _ in range(30):
            V = np.linalg.inv(XX / s2 + np.eye(n_champ) / t2)
            mu = V @ Xd / s2
            dof = n_champ - np.trace(V) / t2
            t2 = max(mu @ mu / dof, 1e-9)
            s2 = ((d - X @ mu) ** 2).sum() / (n - dof)
        A = np.abs(X)
        both = c[:, r] == c[:, r + 5]
        A[rows[both], c[both, r]] = 2
        e2 = (d - X @ mu) ** 2 / s2
        ls = np.zeros(n_champ)
        AA = 0.5 * A.T @ A + np.eye(n_champ) / LS_VAR
        for _ in range(8):
            ls += np.linalg.solve(AA, 0.5 * A.T @ (e2 / np.exp(A @ ls) - 1) - ls / LS_VAR)
        games = np.bincount(np.r_[c[:, r], c[:, r + 5]], minlength=n_champ)
        out.append({"sd": s2 ** 0.5, "mu": mu, "mu_se": np.sqrt(np.diag(V)), "ls": ls, "n": games})
    return out


def main():
    d = load()
    champs = sorted(d["champ"].unique())
    nC = len(champs)
    patches = sorted(d["patch"].unique(), key=lambda p: tuple(map(int, p.split("."))))
    print(f"{d['match_id'].nunique()} games, {nC} champions, patches {patches[0]} to {patches[-1]}")
    out, cov = {}, {}
    R = lambda v, k=4: [round(float(x), k) for x in v]
    for m in LANDMARKS:
        c, gold, y = at_minute(d, m, champs)
        n = len(y)
        mean = np.array([gold[:, [r, r + 5]].mean() for r in range(5)])
        X = design(c, gold, mean, nC)
        tr = np.arange(n) < int(n * (1 - TEST))
        _, _, tau = fit(X[tr], y[tr], nC)
        bt, _, _ = fit(X[tr], y[tr], nC, tau)
        e = X[~tr] @ bt
        acc = float(((e > 0) == (y[~tr] > 0)).mean())
        ll = float((np.logaddexp(0, e) - y[~tr] * e).mean())
        # games level in gold: does the draft alone separate them?
        s = X[:, 6:6 + nC] @ bt[6:6 + nC]
        level = ~tr & (np.abs(X[:, 1:6].sum(1)) < 1)
        lo, hi = np.quantile(s[level], [0.2, 0.8])
        wr = [float(y[level & (s <= lo)].mean()), float(y[level & (s >= hi)].mean())]
        # the shipped model is refit on every game, with the variances found above
        b, V, _ = fit(X, y, nC, tau)
        D = X[:, 1:6]
        tot = D.sum(1)
        w = np.array([np.cov(D[:, r], tot)[0, 1] for r in range(5)]) / tot.var(ddof=1)
        ln = lanes(c, gold, nC)
        out[str(m)] = {
            "n_train": int(tr.sum()), "n_test": int((~tr).sum()), "n": n,
            "accuracy_test": acc, "log_loss_test": ll,
            "level_games": {"n": int(level.sum()), "worst_fifth": round(wr[0], 3), "best_fifth": round(wr[1], 3)},
            "intercept": round(float(b[0]), 5), "role": R(b[1:6], 5), "role_mean": R(mean),
            "strength": R(b[6:6 + nC], 5), "slope": R(b[6 + nC:], 5),
            "tau": R(np.sqrt(tau), 5), "lead_mix": R(w),
            "lane_sd": R([x["sd"] for x in ln]),
            "lane_mu": [R(x["mu"]) for x in ln], "lane_mu_se": [R(x["mu_se"]) for x in ln],
            "lane_ls": [R(x["ls"]) for x in ln],
        }
        # upper triangle, scaled so half precision keeps three digits
        cov[f"v{m}"] = (V[np.triu_indices(len(V))] * 1000).astype(np.float16)
        print(f"min {m}: n={n} acc={acc:.4f} ll={ll:.4f} tau={np.sqrt(tau)} level n={level.sum()} {wr}", flush=True)

    first = d.drop_duplicates(["match_id", "k"])
    counts = pd.crosstab(first["champ"], first["role"]).reindex(index=champs, columns=ROLES, fill_value=0)
    h = hashlib.sha256()
    for f in FILES:
        with open(os.path.join(LAS, f), "rb") as fh:
            for chunk in iter(lambda: fh.read(1 << 20), b""):
                h.update(chunk)
    model = {
        "version": "v4", "region": "LAS", "patches": [patches[0], patches[-1]],
        "games": int(d["match_id"].nunique()),
        "features_sha256_16": h.hexdigest()[:16],
        "roles": ROLES, "champs": champs, "role_games": counts.to_numpy().tolist(),
        "landmarks": out,
    }
    with open(os.path.join(ASSETS_DIR, "model_v4.json"), "w", encoding="utf-8") as f:
        json.dump(model, f, separators=(",", ":"))
    np.savez_compressed(os.path.join(ASSETS_DIR, "model_v4_cov.npz"), **cov)
    print("model written to", ASSETS_DIR)


if __name__ == "__main__":
    main()
