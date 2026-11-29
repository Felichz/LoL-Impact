import math

import numpy as np
import pytest

from app import analysis
from app.features import LANDMARKS, ROLES, match_rows
from conftest import make_match

# Held-out accuracy per minute, as published in the README table
README_ACCURACY = {8: 62.8, 10: 65.9, 12: 69.1, 15: 71.9, 18: 73.2, 20: 74.9}


def test_shipped_model_has_six_minute_models():
    m = analysis.model()
    assert m["version"] == "v3-full"
    assert sorted(int(k) for k in m["landmarks"]) == LANDMARKS
    for L in m["landmarks"].values():
        n = len(L["col_order"])
        assert set(L["coefs"]) == set(L["col_order"])
        cov = np.array(L["cov"])
        assert cov.shape == (n, n)
        assert np.allclose(cov, cov.T)
        assert (np.diag(cov) >= 0).all()


def test_accuracy_matches_readme():
    for lm, acc in README_ACCURACY.items():
        assert round(analysis.model()["landmarks"][str(lm)]["accuracy_test"] * 100, 1) == acc


def test_role_gold_slopes_are_positive():
    # More gold for your team in any role never lowers your win chance
    for L in analysis.model()["landmarks"].values():
        for r in ROLES:
            assert L["coefs"][f"rol_gold:{r}"] > 0


def test_sigmoid_bounds():
    assert analysis.sigmoid(0) == 0.5
    assert 0 < analysis.sigmoid(-1e6) < analysis.sigmoid(1e6) < 1
    assert math.isclose(analysis.sigmoid(2) + analysis.sigmoid(-2), 1.0)


def test_match_rows_only_reached_minutes():
    match, tl = make_match(minutes=16)  # frames 0..15
    rows = match_rows(match, tl)
    assert [r["landmark"] for r in rows] == [8, 10, 12, 15]
    assert rows[0]["patch"] == "16.19"
    for r in rows:
        # advantages are measured against the mean of the ten players
        assert abs(sum(p["gold_adv"] for p in r["players"])) < 1e-6
        assert abs(sum(p["cs_adv"] for p in r["players"])) < 1e-6


def test_match_rows_counts_kills_up_to_the_minute():
    match, tl = make_match()
    tl["info"]["frames"][9]["events"].append(
        {"type": "CHAMPION_KILL", "killerId": 3, "victimId": 8})
    rows = {r["landmark"]: r for r in match_rows(match, tl)}
    p3 = lambda lm: next(p for p in rows[lm]["players"] if p["name"] == "p3")
    p8 = lambda lm: next(p for p in rows[lm]["players"] if p["name"] == "p8")
    assert p3(8)["kills"] == 0
    assert p3(10)["kills"] == 1 and p8(10)["deaths"] == 1


def test_curve_probabilities_and_intervals():
    match, tl = make_match(gold={1: 800, 3: 1500, 7: 600})
    curve = analysis.winprob_curve(match_rows(match, tl))
    assert [c["landmark"] for c in curve] == LANDMARKS
    for c in curve:
        assert 0 <= c["lo"] <= c["p_blue"] <= c["hi"] <= 1
        assert len(c["contribs"]) == 5
        for b in c["contribs"]:
            assert b["identificado"] == (abs(b["pp"]) > 1.96 * b["se_pp"])


def test_more_blue_mid_gold_raises_blue_win_chance():
    base = analysis.winprob_curve(match_rows(*make_match()))
    ahead = analysis.winprob_curve(match_rows(*make_match(gold={3: 2000})))
    for b, a in zip(base, ahead):
        assert a["p_blue"] > b["p_blue"]
        mid = next(x for x in a["contribs"] if x["rol"] == "MIDDLE")
        assert mid["pp"] > 0 and mid["val_k"] == pytest.approx(2.0)


def test_even_game_has_zero_lane_contributions():
    for c in analysis.winprob_curve(match_rows(*make_match())):
        assert all(b["pp"] == 0 and b["val_k"] == 0 for b in c["contribs"])


def test_percentile_is_monotonic_and_bounded():
    vals = [analysis.percentile("MIDDLE", 10, g) for g in (-5000, -500, 0, 500, 5000)]
    assert vals == sorted(vals)
    assert vals[0] == 0 and vals[-1] == 100
    assert analysis.percentile("NOROLE", 10, 0) is None


def test_analyze_match_shape():
    match, tl = make_match(minutes=21, blue_win=False)
    out = analysis.analyze_match(match, tl)
    assert out["match_id"] == "LA2_TEST"
    assert out["blue_win"] == 0
    assert out["duration_min"] == 22
    assert len(out["curve"]) == 6
    assert len(out["players"]) == 6 * 10
    assert len(out["final"]) == 10
