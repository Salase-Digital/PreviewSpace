"""Protected page that asks one Jenkins job to build a PR preview."""

import argparse
import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import threading
import time
import urllib.error
import urllib.request
from dataclasses import dataclass, field
from pathlib import Path
from urllib.parse import quote, urlencode, urlsplit

from flask import Flask, Response, abort, g, jsonify, request

PR_PATTERN = re.compile(r"[1-9][0-9]{0,5}")
USER_PATTERN = re.compile(r"([a-z][a-z0-9-]{0,31}):([0-9a-f]{64})")
QUEUE_PATTERN = re.compile(r"/queue/item/([0-9]+)/?$")
REPO = "Salase-Digital/PreviewSpace"
FINAL = {"online", "failed", "unknown"}
MAX_BODY = 1_000_000
MAX_RUNS = 200


class RemoteError(Exception):
    """A remote service did not give a usable answer."""


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


# No redirects and no proxy, so the Jenkins token only reaches the configured host.
opener = urllib.request.build_opener(NoRedirect, urllib.request.ProxyHandler({}))


def http(url, method="GET", headers=None, data=None):
    """Return status, headers and body text. Raise RemoteError without details."""
    outgoing = urllib.request.Request(url, method=method, headers=headers or {}, data=data)
    try:
        with opener.open(outgoing, timeout=5) as response:
            return response.status, response.headers, response.read(MAX_BODY).decode("utf-8", "replace")
    except urllib.error.HTTPError as error:
        with error:
            return error.code, error.headers, ""
    except (OSError, ValueError) as error:
        raise RemoteError from error


def parse_json(text):
    try:
        value = json.loads(text)
    except ValueError as error:
        raise RemoteError from error
    if not isinstance(value, dict):
        raise RemoteError
    return value


class Jenkins:
    def __init__(self, url, job, user, token):
        self.url = url.rstrip("/")
        path = "/".join(f"job/{quote(part, safe='')}" for part in job.strip("/").split("/"))
        self.job_url = f"{self.url}/{path}"
        credentials = base64.b64encode(f"{user}:{token}".encode()).decode()
        self.headers = {"Authorization": f"Basic {credentials}"}

    def start(self, pr):
        """Request a build and return its queue item number."""
        status, headers, _ = http(
            f"{self.job_url}/buildWithParameters", "POST", self.headers,
            urlencode({"PR_NUMBER": pr}).encode(),
        )
        match = QUEUE_PATTERN.search(headers.get("Location") or "")
        if status != 201 or not match:
            raise RemoteError
        return match[1]

    def read(self, url):
        status, _, body = http(url, headers=self.headers)
        if status != 200:
            raise RemoteError
        return parse_json(body)

    def queue_item(self, number):
        return self.read(f"{self.url}/queue/item/{number}/api/json?tree=cancelled,executable[number]")

    def build(self, number):
        return self.read(f"{self.job_url}/{number}/api/json?tree=building,result,description")


@dataclass
class Run:
    pr: str
    queue_item: str
    clock: callable
    id: str = field(default_factory=lambda: secrets.token_hex(8))
    state: str = "queued"
    reason: str | None = None
    build: int | None = None
    commit: str | None = None

    def __post_init__(self):
        self.started = self.last_check = self.clock()
        self.silent_since = None
        self.verify_since = None
        self.lock = threading.Lock()

    def finish(self, state, reason=None):
        self.state, self.reason = state, reason

    def public(self, base_url):
        return {
            "id": self.id, "pr": self.pr, "state": self.state, "reason": self.reason,
            "build": self.build, "commit": self.commit,
            "url": f"{base_url}/pr-{self.pr}/" if self.state == "online" else None,
        }


class Tracker:
    CHECK_INTERVAL = 2
    SILENCE_LIMIT = 60
    VERIFY_LIMIT = 45
    TOTAL_LIMIT = 45 * 60

    def __init__(self, jenkins, base_url, clock=time.monotonic):
        self.jenkins = jenkins
        self.base_url = base_url.rstrip("/")
        self.clock = clock
        self.runs = {}
        self.lock = threading.Lock()

    def start(self, pr):
        """Return the run and whether it is new. A PR has one active run at a time."""
        with self.lock:
            for run in self.runs.values():
                if run.pr == pr and run.state not in FINAL:
                    return run, False
            run = Run(pr, self.jenkins.start(pr), self.clock)
            while len(self.runs) >= MAX_RUNS:
                del self.runs[next(iter(self.runs))]
            self.runs[run.id] = run
            return run, True

    def refresh(self, run):
        with run.lock:
            now = self.clock()
            if run.state in FINAL or now - run.last_check < self.CHECK_INTERVAL:
                return
            run.last_check = now
            if now - run.started > self.TOTAL_LIMIT:
                run.finish("unknown", "timeout")
                return
            try:
                self.advance(run, now)
                run.silent_since = None
            except RemoteError:
                if run.silent_since is None:
                    run.silent_since = now
                elif now - run.silent_since > self.SILENCE_LIMIT:
                    run.finish("unknown", "jenkins")

    def advance(self, run, now):
        if run.state == "queued":
            item = self.jenkins.queue_item(run.queue_item)
            if item.get("cancelled"):
                run.finish("failed", "cancelled")
            elif item.get("executable"):
                run.build = item["executable"]["number"]
                run.state = "building"
        if run.state == "building":
            build = self.jenkins.build(run.build)
            if build.get("building") or build.get("result") is None:
                return
            if build["result"] != "SUCCESS":
                run.finish("failed", "cancelled" if build["result"] == "ABORTED" else "build")
                return
            match = re.fullmatch(rf"PR {run.pr} ([0-9a-f]{{40}})", (build.get("description") or "").strip())
            if not match:
                run.finish("unknown", "commit")
                return
            run.commit = match[1]
            run.state = "verifying"
            run.verify_since = now
        if run.state == "verifying":
            if self.preview_shows(run.pr, run.commit):
                run.finish("online")
            elif now - run.verify_since > self.VERIFY_LIMIT:
                run.finish("failed", "verification")

    def preview_shows(self, pr, commit):
        try:
            status, _, body = http(f"{self.base_url}/pr-{pr}/health")
            if status != 200 or parse_json(body).get("status") != "ok":
                return False
            status, _, page = http(f"{self.base_url}/pr-{pr}/")
            return status == 200 and f"<strong>{commit}</strong>" in page
        except RemoteError:
            return False


def load_users(path):
    users = {}
    for line in Path(path).read_text().splitlines():
        if not line.strip():
            continue
        match = USER_PATTERN.fullmatch(line.strip())
        if not match:
            raise ValueError("Invalid line in the users file")
        users[match[1]] = match[2]
    if not users:
        raise ValueError("The users file is empty")
    return users


def is_open_pr(pr):
    """Accept an open PR to main whose branch is in this repository, not in a fork."""
    status, _, body = http(f"https://api.github.com/repos/{REPO}/pulls/{pr}", headers={"User-Agent": "preview-trigger"})
    if status == 404:
        return False
    if status != 200:
        raise RemoteError
    pull = parse_json(body)
    try:
        source = (pull["head"]["repo"] or {}).get("full_name")
        return pull["state"] == "open" and pull["base"]["ref"] == "main" and source == REPO
    except (KeyError, TypeError) as error:
        raise RemoteError from error


def parse_allowed(value):
    """Return a check for PR numbers: the word open, or a fixed list."""
    if value.strip() == "open":
        return is_open_pr
    numbers = {item.strip() for item in value.split(",") if item.strip()}
    if not numbers or not all(PR_PATTERN.fullmatch(item) for item in numbers):
        raise ValueError("ALLOWED_PRS must be open, or PR numbers separated by commas")
    return numbers.__contains__


def create_app(tracker, users, allowed):
    app = Flask(__name__, static_url_path="/static")
    app.config["MAX_CONTENT_LENGTH"] = 1024

    @app.before_request
    def authenticate():
        if request.path == "/health":
            return None
        given = request.authorization
        name = given.username if given and given.type == "basic" else None
        digest = hashlib.sha256(((given.password if name else None) or "").encode()).hexdigest()
        if not hmac.compare_digest(digest, users.get(name, "0" * 64)):
            return Response("Login required\n", 401, {"WWW-Authenticate": 'Basic realm="PreviewSpace team"'})
        g.user = name
        return None

    @app.after_request
    def secure(response):
        response.headers["Cache-Control"] = "no-store"
        response.headers["Content-Security-Policy"] = (
            "default-src 'none'; connect-src 'self'; img-src 'self'; script-src 'self'; "
            "style-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
        )
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["X-Content-Type-Options"] = "nosniff"
        return response

    @app.get("/health")
    def health():
        return jsonify(status="ok")

    @app.get("/")
    def index():
        return app.send_static_file("index.html")

    @app.post("/api/runs")
    def start():
        # Another site can make a browser send the login, but not from this origin.
        origin = urlsplit(request.headers.get("Origin", ""))
        if not origin.netloc or origin.netloc != request.host or not request.is_json:
            abort(403)
        body = request.get_json(silent=True)
        pr = body.get("pr") if isinstance(body, dict) else None
        if not isinstance(pr, str) or not PR_PATTERN.fullmatch(pr):
            return jsonify(error="invalid"), 400
        try:
            permitted = allowed(pr)
        except RemoteError:
            return jsonify(error="github"), 502
        if not permitted:
            return jsonify(error="not_allowed"), 403
        try:
            run, created = tracker.start(pr)
        except RemoteError:
            app.logger.warning("user=%s pr=%s start failed", g.user, pr)
            return jsonify(error="jenkins"), 502
        app.logger.warning("user=%s pr=%s queue_item=%s new=%s", g.user, pr, run.queue_item, created)
        return jsonify(run.public(tracker.base_url)), 202

    @app.get("/api/runs/<run_id>")
    def show(run_id):
        run = tracker.runs.get(run_id)
        if run is None:
            return jsonify(error="unknown_run"), 404
        tracker.refresh(run)
        return jsonify(run.public(tracker.base_url))

    return app


def from_environment():
    env = os.environ
    jenkins = Jenkins(
        env["JENKINS_URL"], env["JENKINS_JOB"], env["JENKINS_USER"],
        Path(env["JENKINS_TOKEN_FILE"]).read_text().strip(),
    )
    return create_app(
        Tracker(jenkins, env["PREVIEW_BASE_URL"]),
        load_users(env["USERS_FILE"]), parse_allowed(env["ALLOWED_PRS"]),
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("serve", "new-user"))
    parser.add_argument("name", nargs="?")
    args = parser.parse_args()
    if args.action == "new-user":
        password = secrets.token_urlsafe(24)
        line = f"{args.name}:{hashlib.sha256(password.encode()).hexdigest()}"
        if not USER_PATTERN.fullmatch(line):
            parser.error("Use a name with lowercase letters, digits and dashes")
        print(f"Password: {password}\nLine for the users file: {line}")
    else:
        from waitress import serve
        serve(from_environment(), listen="0.0.0.0:8080", threads=8)


if __name__ == "__main__":
    main()
