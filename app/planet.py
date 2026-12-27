"""Derive a planet from the version, so every commit gets its own world."""

import hashlib

KINDS = ("ocean", "lava", "ice", "gas", "jungle", "desert")
STARTS = ("Vel", "Kor", "Zan", "Ari", "Tho", "Lum", "Nex", "Ory", "Pyr", "Sol", "Quo", "Mir")
MIDDLES = ("a", "o", "i", "ae", "u", "ei", "ora", "ani")
ENDS = ("ris", "thea", "x", "dor", "nix", "lia", "vos", "mund", "pia", "tron", "gard", "sis")


def planet_for(version):
    """Return the same planet for the same version, on every host."""
    digest = hashlib.sha256(version.encode()).digest()
    return {
        "name": (
            STARTS[digest[0] % len(STARTS)]
            + MIDDLES[digest[1] % len(MIDDLES)]
            + ENDS[digest[2] % len(ENDS)]
        ),
        "kind": KINDS[digest[3] % len(KINDS)],
        "hue": int.from_bytes(digest[4:6], "big") % 360,
        "rings": digest[6] % 5 < 2,
        "moons": digest[7] % 4,
        "seed": int.from_bytes(digest[8:12], "big"),
    }
