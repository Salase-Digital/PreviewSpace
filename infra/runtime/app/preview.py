#!/usr/bin/env python3
"""Manage a single PreviewSpace PR route on ps-runtime01."""

import argparse
import fcntl
import json
import os
import re
import socket
import subprocess
import tempfile
import time
from pathlib import Path

HOST = "previewspace-salase.duckdns.org"
ROUTES = Path("/home/ubuntu/previewspace-traefik-https/routes")
REPO = Path(__file__).resolve().parents[3]
IMAGE_PATTERN = r"ghcr\.io/salase-digital/previewspace@sha256:[0-9a-f]{64}"


def command(*args, capture=False, env=None):
    result = subprocess.run(
        args, check=True, text=True, capture_output=capture, env=env, timeout=90
    )
    return result.stdout.strip() if capture else None


def compose(project, *args, env=None):
    command(
        "docker", "compose", "-p", project,
        "-f", str(REPO / "compose.yaml"),
        "-f", str(Path(__file__).with_name("compose.isolation.yaml")),
        *args, env=env
    )


def route_bytes(name, project):
    return (json.dumps({"http": {
        "routers": {name: {
            "entryPoints": ["websecure"],
            "rule": f"Host(`{HOST}`) && PathPrefix(`/{name}/`)",
            "priority": 100,
            "service": name,
            "middlewares": [name],
            "tls": {"certResolver": "duckdns"},
        }},
        "middlewares": {name: {"stripPrefix": {"prefixes": [f"/{name}"]}}},
        "services": {name: {"loadBalancer": {
            "servers": [{"url": f"http://{project}-app-1:8080"}],
        }}},
    }}, indent=2) + "\n").encode()


def replace_route(path, content):
    with tempfile.NamedTemporaryFile(dir=path.parent, prefix=".preview-", delete=False) as file:
        candidate = Path(file.name)
    try:
        candidate.write_bytes(content)
        candidate.chmod(0o644)
        candidate.replace(path)
    finally:
        candidate.unlink(missing_ok=True)


def current_project(path, name):
    if not path.exists():
        return None, None
    content = path.read_bytes()
    url = json.loads(content)["http"]["services"][name]["loadBalancer"]["servers"][0]["url"]
    match = re.fullmatch(rf"http://(previewspace-{name}-[0-9a-f]{{12}})-app-1:8080", url)
    if not match or content != route_bytes(name, match[1]):
        raise ValueError(f"Refusing to replace unmanaged route: {path}")
    return match[1], content


def request(path):
    return command(
        "curl", "--silent", "--show-error", "--noproxy", "*", "--max-time", "3",
        "--resolve", f"{HOST}:443:192.168.0.12", "--write-out", "\n%{http_code}",
        f"https://{HOST}{path}", capture=True,
    ).rsplit("\n", 1)


def verify(name, commit=None):
    for attempt in range(10):
        try:
            body, status = request(f"/{name}/health")
            if commit is None and status == "404":
                return
            if commit is not None and status == "200" and json.loads(body) == {"status": "ok"}:
                page, page_status = request(f"/{name}/")
                if page_status == "200" and f"<strong>{commit}</strong>" in page:
                    return
        except (ValueError, subprocess.SubprocessError):
            pass
        if attempt < 9:
            time.sleep(2)
    raise RuntimeError(f"HTTPS verification failed for /{name}/")


def deploy(name, path, previous, prior_route, image, commit):
    revision = command(
        "docker", "image", "inspect", "--format",
        '{{index .Config.Labels "org.opencontainers.image.revision"}}', image, capture=True,
    )
    if revision != commit:
        raise ValueError("Local image revision does not match the requested commit")

    project = f"previewspace-{name}-{image[-64:-52]}"
    if project == previous:
        verify(name, commit)
        return

    env = dict(os.environ, PREVIEW_IMAGE=image, APP_VERSION=commit)
    try:
        compose(project, "up", "-d", "--no-build", "--pull", "never", env=env)
        replace_route(path, route_bytes(name, project))
        verify(name, commit)
    except Exception:
        if prior_route is None:
            path.unlink(missing_ok=True)
        else:
            replace_route(path, prior_route)
        compose(project, "down", env=env)
        raise

    if previous:
        compose(previous, "down")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    actions = parser.add_subparsers(dest="action", required=True)
    for action in ("deploy", "remove"):
        subparser = actions.add_parser(action)
        subparser.add_argument("pr")
        if action == "deploy":
            subparser.add_argument("commit")
            subparser.add_argument("image")
    args = parser.parse_args()

    if not re.fullmatch(r"[1-9][0-9]{0,5}", args.pr):
        parser.error("PR number must be a positive integer of at most six digits")
    if args.action == "deploy" and (
        not re.fullmatch(r"[0-9a-f]{40}", args.commit)
        or not re.fullmatch(IMAGE_PATTERN, args.image)
    ):
        parser.error("Expected a full commit SHA and a PreviewSpace GHCR digest")
    if socket.gethostname().split(".")[0] != "ps-runtime01":
        parser.error("Run this command only on ps-runtime01")

    name = f"pr-{args.pr}"
    path = ROUTES / f"{name}.yml"
    with (ROUTES / f".{name}.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        previous, prior_route = current_project(path, name)
        if args.action == "deploy":
            deploy(name, path, previous, prior_route, args.image, args.commit)
        else:
            if previous:
                compose(previous, "down")
                path.unlink()
            verify(name)
    print(f"{args.action}: https://{HOST}/{name}/ verified")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, RuntimeError, subprocess.SubprocessError) as error:
        raise SystemExit(f"Preview operation failed: {error}") from None
