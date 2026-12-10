import math

import numpy as np
import pytest

from app import analysis, model
from app.features import LANDMARKS, ROLES, match_rows
from conftest import make_match

# Held-out accuracy per minute, as published in the README table
README_ACCURACY = {8: 67.6, 10: 68.9, 12: 71.7, 15: 74.2, 18: 76.4, 20: 77.1}


def test_shipped_model_has_six_minute_models():
    assert model.model()["version"] == "v4"
    assert model.minutes() == LANDMARKS
    n = len(model.model()["champs"])
    for m in LANDMARKS:
        M = model.minute(m)
        assert M.V.shape == (6 + 2 * n,) * 2 and len(M.b) == 6 + 2 * n
        assert np.linalg.eigvalsh(M.V).min() > 0


def test_accuracy_matches_readme():
    for lm, acc in README_ACCURACY.items():
        assert round(model.model()["landmarks"][str(lm)]["accuracy_test"] * 100, 1) == acc


def test_more_gold_helps_with_every_champion_in_every_role():
    n = len(model.model()["champs"])
    for m in LANDMARKS:
        M = model.minute(m)
        for r in range(4):
            for i in range(n):
                assert M.b[M.role(r)] + M.b[M.u(i)] > 0


def test_spectator_names_and_data_dragon_names_find_the_same_champion():
    assert model.champ_index("Fiddlesticks") == model.champ_index("FiddleSticks") is not None


def test_roles_come_from_smite_and_where_champions_are_played():
    roles = model.infer_roles([("Riven", {4, 12}), ("Lucian", {4, 7}), ("Kaisa", {4, 14}),
                               ("Nautilus", {4, 3}), ("Galio", {11, 4})])
    assert roles["Galio"] == "JUNGLE" and roles["Nautilus"] == "UTILITY" and roles["Riven"] == "TOP"
    assert sorted(roles.values()) == sorted(ROLES)


def test_sigmoid_bounds():
    assert model.sigmoid(0) == 0.5
    assert 0 < model.sigmoid(-1e6) < model.sigmoid(1e6) < 1
    assert math.isclose(model.sigmoid(2) + model.sigmoid(-2), 1.0)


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
            assert b["lo"] <= b["pp"] <= b["hi"]
            assert b["identificado"] == (b["lo"] > 0 or b["hi"] < 0) or min(abs(b["lo"]), abs(b["hi"])) < 0.1


def test_the_curve_is_the_draft_plus_the_lanes():
    logit = lambda pp: math.log((50 + pp) / (50 - pp))
    c = analysis.winprob_curve(match_rows(*make_match(gold={1: 800, 3: 900, 7: 600}, champ="Darius")))[3]
    total = logit(c["draft"]["pp"]) + sum(logit(b["pp"]) for b in c["contribs"])
    assert model.sigmoid(total) == pytest.approx(c["p_blue"], abs=0.005)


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
        assert c["p_blue"] == pytest.approx(model.sigmoid(model.minute(c["landmark"]).b[0]))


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
