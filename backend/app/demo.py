"""Bundled demo: a snapshot of real games, served when the deployment has no live Riot key.

The snapshot is the author's own account (LP Felix#LAS). Other players' Riot IDs are removed
when it is built (`python -m app.build_demo`), so only champions, roles and stats remain.
"""
import os

from .paths import ASSETS_DIR
from .riot import load_json

DEMO_DIR = os.path.join(ASSETS_DIR, "demo")


def _norm(riot_id):
    return riot_id.partition("#")[0].replace(" ", "").lower()


def info():
    """What the frontend needs to offer the demo, or None if there is no snapshot."""
    meta = load_json(os.path.join(DEMO_DIR, "meta.json"))
    return meta or None


def is_demo(riot_id):
    meta = info()
    return bool(meta) and _norm(riot_id) == _norm(meta["riot_id"])


def profile():
    return load_json(os.path.join(DEMO_DIR, "profile.json"))


def match(match_id):
    if not match_id.replace("_", "").isalnum():
        return None
    return load_json(os.path.join(DEMO_DIR, "matches", f"{match_id}.json"))


def live():
    return load_json(os.path.join(DEMO_DIR, "live.json"))
