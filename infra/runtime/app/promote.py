#!/usr/bin/env python3
"""Promote a tested main image to the fixed demo app on ps-runtime01."""

import argparse
import fcntl
import os
import re
import socket
import subprocess
from pathlib import Path

import preview

APP = Path("/home/ubuntu/previewspace-ghcr-preview")
PROJECT = "previewspace-ghcr-preview"


def read_settings(text):
    return dict(line.split("=", 1) for line in text.splitlines() if "=" in line and not line.startswith("#"))


def with_version(text, image, commit):
    """Return the .env text with another image and commit. Keep all other lines."""
    values = {"PREVIEW_IMAGE": image, "APP_VERSION": commit}
    if not values.keys() <= read_settings(text).keys():
        raise ValueError("The .env file has no PREVIEW_IMAGE and APP_VERSION")
    lines = []
    for line in text.splitlines():
        key = line.split("=", 1)[0]
        lines.append(f"{key}={values[key]}" if key in values else line)
    return "\n".join(lines) + "\n"


def write(path, text):
    candidate = path.with_name(f"{path.name}.new")
    candidate.touch(mode=0o600)
    candidate.write_text(text)
    candidate.replace(path)


def start():
    # Compose reads the .env file next to the first Compose file.
    # The environment must not override that file.
    env = {key: value for key, value in os.environ.items() if key not in ("PREVIEW_IMAGE", "APP_VERSION", "PREVIEW_PORT")}
    preview.command(
        "docker", "compose", "-p", PROJECT,
        "-f", str(APP / "compose.yaml"), "-f", str(APP / "compose.isolation.yaml"),
        "up", "-d", "--no-build", "--pull", "never", env=env,
    )


def switch(new):
    """Start the version in new. Restore the running version if it does not come online."""
    current = APP / ".env"
    old = current.read_text()
    commit = read_settings(new)["APP_VERSION"]
    if new == old:
        preview.verify("demo", commit)
        return
    write(current, new)
    try:
        start()
        preview.verify("demo", commit)
    except Exception:
        write(current, old)
        start()
        raise
    write(APP / ".env.previous", old)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    actions = parser.add_subparsers(dest="action", required=True)
    promote = actions.add_parser("promote")
    promote.add_argument("commit")
    promote.add_argument("image")
    actions.add_parser("rollback")
    args = parser.parse_args()

    if args.action == "promote" and (
        not re.fullmatch(r"[0-9a-f]{40}", args.commit)
        or not re.fullmatch(preview.IMAGE_PATTERN, args.image)
    ):
        parser.error("Expected a full commit SHA and a PreviewSpace GHCR digest")
    if socket.gethostname().split(".")[0] != "ps-runtime01":
        parser.error("Run this command only on ps-runtime01")

    with (APP / ".promote.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        if args.action == "promote":
            revision = preview.command(
                "docker", "image", "inspect", "--format",
                '{{index .Config.Labels "org.opencontainers.image.revision"}}', args.image, capture=True,
            )
            if revision != args.commit:
                raise ValueError("Local image revision does not match the requested commit")
            switch(with_version((APP / ".env").read_text(), args.image, args.commit))
        else:
            switch((APP / ".env.previous").read_text())
    print(f"{args.action}: https://{preview.HOST}/demo/ verified")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, RuntimeError, subprocess.SubprocessError) as error:
        raise SystemExit(f"Promotion failed: {error}") from None
