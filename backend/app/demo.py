"""Bundled demo: a snapshot of real games, served when the deployment has no live Riot key.

The snapshot is the author's own account (LP Felix#LAS). Other players' Riot IDs are removed
when it is built (`python -m app.build_demo`), so only champions, roles and stats remain.
"""
import os

from .paths import ASSETS_DIR
from .riot import load_json

DEMO_DIR = os.path.join(ASSETS_DIR, "demo")


def _norm(riot_id):
    name, _, tag = riot_id.partition("#")
    return name.replace(" ", "").lower(), tag.strip().lower()


def info():
    """What the frontend needs to offer the demo, or None if there is no snapshot."""
    meta = load_json(os.path.join(DEMO_DIR, "meta.json"))
    return meta or None


def is_demo(riot_id):
    """The demo account, typed with or without its tag (a different tag is another account)."""
    meta = info()
    if not meta:
        return False
    name, tag = _norm(riot_id)
    want_name, want_tag = _norm(meta["riot_id"])
    return name == want_name and tag in ("", want_tag)


def profile():
    return load_json(os.path.join(DEMO_DIR, "profile.json"))


def match(match_id):
    if not match_id.replace("_", "").isalnum():
        return None
    return load_json(os.path.join(DEMO_DIR, "matches", f"{match_id}.json"))


def live():
    return load_json(os.path.join(DEMO_DIR, "live.json"))
