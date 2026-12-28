#!/usr/bin/python3 -I
"""Check GitHub before removing managed preview routes."""

import importlib.util
import json
from pathlib import Path
import re
import socket
import subprocess
import sys
from urllib.request import Request, urlopen

REPO = "Salase-Digital/PreviewSpace"
PREVIEW = Path("/opt/previewspace/isolated-preview/infra/runtime/app/preview.py")


def closed_on_github(number):
    request = Request(
        f"https://api.github.com/repos/{REPO}/pulls/{number}",
        headers={"Accept": "application/vnd.github+json", "User-Agent": "PreviewSpace-Jenkins"},
    )
    with urlopen(request, timeout=10) as response:
        pr = json.load(response)
    if (
        pr["number"] != int(number)
        or pr["base"]["repo"]["full_name"] != REPO
        or pr["base"]["ref"] != "main"
        or pr["state"] not in {"open", "closed"}
    ):
        raise ValueError(f"Unexpected GitHub response for PR #{number}")
    print(f"PR #{number}: {pr['state']}", flush=True)
    return pr["state"] == "closed"


def main():
    if socket.gethostname().split(".")[0] != "ps-runtime01":
        raise ValueError("Run only on ps-runtime01")
    if sys.argv[1:] not in (["--dry-run"], ["--apply"]):
        raise ValueError("Expected --dry-run or --apply")

    spec = importlib.util.spec_from_file_location("previewspace_runtime", PREVIEW)
    runtime = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(runtime)
    if not runtime.ROUTES.is_dir():
        raise ValueError("Missing runtime routes directory")

    closed = []
    for path in sorted(runtime.ROUTES.glob("pr-*.yml")):
        match = re.fullmatch(r"pr-([1-9][0-9]{0,5})", path.stem)
        if not match or path.is_symlink():
            continue
        project, _ = runtime.current_project(path, path.stem)
        if project and closed_on_github(match[1]):
            closed.append(match[1])

    if not closed:
        print("No closed managed previews found.")
    for number in closed:
        if sys.argv[1:] == ["--dry-run"]:
            print(f"Would remove PR #{number}")
        elif closed_on_github(number):
            subprocess.run([sys.executable, "-I", PREVIEW, "remove", number], check=True)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, TypeError, IndexError, subprocess.SubprocessError) as error:
        raise SystemExit(f"Cleanup stopped: {error}") from None
