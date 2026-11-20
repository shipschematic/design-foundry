"""Reader for configs/theme.json — the single source of truth for colour.

Replaces the two disconnected dicts that used to hold these values in Python
(VARIANT_BG in generate_demos.py and the dead VARIANT_STROKE in create_loader.py).

Deliberately a top-level module, NOT part of the core package: core/__init__.py
imports the full lottie engine, so `from core.theme import ...` would force every
consumer to have lottie installed. generate_demos.py is stdlib-only and must stay
that way, because the default python on PATH has no project venv.
"""

import json
import os

ROOT = os.path.dirname(os.path.abspath(__file__))
THEME_PATH = os.path.join(ROOT, "theme.json")


def load_theme():
    with open(THEME_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def variant_theme(variant, pack=None, theme=None):
    """Return {"ink": ..., "bg": ...} for a variant, applying any pack override.

    Raises KeyError on an unknown variant instead of silently defaulting, which is
    what let the light-variant background swap fail quietly before.
    """
    theme = theme or load_theme()
    colors = dict(theme["variants"][variant])
    if pack:
        override = theme.get("pack_overrides", {}).get(pack, {}).get(variant, {})
        colors.update(override)
    return colors
