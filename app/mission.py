"""Mission settings: the one file to edit for a visible change in a demo PR.

Change THEME or HEADLINE, open a pull request, and the preview looks different.
An unknown THEME makes the tests fail, which shows that the pipeline blocks it.
"""

HEADLINE = "Fuel the rocket together"

# Pick one of the THEMES below: nebula, solar, aurora or magenta.
THEME = "nebula"

THEMES = {
    "nebula": {"bg": "#070c14", "panel": "#0f1b2a", "accent": "#00e5ff", "accent2": "#338ced"},
    "solar": {"bg": "#150a05", "panel": "#28160d", "accent": "#ffb020", "accent2": "#ff5a36"},
    "aurora": {"bg": "#04120e", "panel": "#0b231c", "accent": "#3dffa2", "accent2": "#12a594"},
    "magenta": {"bg": "#12071a", "panel": "#221030", "accent": "#ff7ad1", "accent2": "#8b5cf6"},
}


def theme_colors(name=None):
    name = name or THEME
    if name not in THEMES:
        raise ValueError(f"Unknown theme '{name}', choose one of: {', '.join(THEMES)}")
    return THEMES[name]
