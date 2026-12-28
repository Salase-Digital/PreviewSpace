import base64
import hashlib
import json

import pytest

import trigger
from trigger import RemoteError, Tracker, create_app, load_users, parse_allowed

NEW = "a" * 40
OLD = "b" * 40
AUTH = {"Authorization": "Basic " + base64.b64encode(b"senne:secret").decode()}
ORIGIN = AUTH | {"Origin": "http://localhost"}


class FakeJenkins:
    def __init__(self):
        self.started = []
        self.item = {}
        self.state = {"building": True, "result": None}
        self.down = False

    def start(self, pr):
        self.answer()
        self.started.append(pr)
        return str(len(self.started))

    def answer(self, value=None):
        if self.down:
            raise RemoteError
        return value

    def queue_item(self, number):
        return self.answer(self.item)

    def build(self, number):
        return self.answer(self.state)


@pytest.fixture
def setup(monkeypatch):
    class Setup:
        now = 0
        jenkins = FakeJenkins()
        page = OLD
        health = '{"status":"ok"}'

        def http(self, url, *args):
            body = self.health if url.endswith("/health") else f"<strong>{self.page}</strong>"
            return 200, {}, body

        def start(self, pr="36", headers=ORIGIN):
            return self.client.post("/api/runs", json={"pr": pr}, headers=headers)

        def poll(self, run, seconds=3):
            self.now += seconds
            return self.client.get(f"/api/runs/{run['id']}", headers=AUTH).get_json()

    setup = Setup()
    monkeypatch.setattr(trigger, "http", setup.http)
    tracker = Tracker(setup.jenkins, "https://preview.test", clock=lambda: setup.now)
    users = {"senne": hashlib.sha256(b"secret").hexdigest()}
    setup.client = create_app(tracker, users, parse_allowed("36,37")).test_client()
    return setup


def finish(setup, description=f"PR 36 {NEW}", result="SUCCESS"):
    setup.jenkins.item = {"executable": {"number": 7}}
    setup.jenkins.state = {"building": False, "result": result, "description": description}


@pytest.mark.parametrize("path", ["/", "/static/trigger.js", "/api/runs/x"])
def test_login_is_required(setup, path):
    assert setup.client.get(path).status_code == 401
    wrong = {"Authorization": "Basic " + base64.b64encode(b"senne:wrong").decode()}
    unknown = {"Authorization": "Basic " + base64.b64encode(b"nobody:").decode()}
    assert setup.client.get(path, headers=wrong).status_code == 401
    assert setup.client.get(path, headers=unknown).status_code == 401


def test_start_requires_login(setup):
    assert setup.start(headers={"Origin": "http://localhost"}).status_code == 401
    assert setup.jenkins.started == []


@pytest.mark.parametrize("origin", [None, "null", "https://previewspace-salase.duckdns.org", "http://localhost:81"])
def test_other_origins_cannot_start(setup, origin):
    headers = AUTH | ({"Origin": origin} if origin else {})
    assert setup.start(headers=headers).status_code == 403
    assert setup.jenkins.started == []


def test_form_posts_cannot_start(setup):
    assert setup.client.post("/api/runs", data={"pr": "36"}, headers=ORIGIN).status_code == 403


@pytest.mark.parametrize("pr", ["", "0", "036", "1000000", "36\n", "36&job=x", "٣", 36, None])
def test_invalid_numbers(setup, pr):
    assert setup.start(pr).status_code == 400
    assert setup.jenkins.started == []


def test_only_allowed_prs(setup):
    assert setup.start("38").get_json() == {"error": "not_allowed"}
    assert setup.jenkins.started == []


def pull(state="open", base="main", repo=trigger.REPO):
    return {"state": state, "base": {"ref": base}, "head": {"repo": repo and {"full_name": repo}}}


@pytest.mark.parametrize("status, body, expected", [
    (200, pull(), True),
    (200, pull(state="closed"), False),
    (200, pull(base="other"), False),
    (200, pull(repo="someone/PreviewSpace"), False),
    (200, pull(repo=None), False),
    (404, {}, False),
])
def test_open_mode(monkeypatch, status, body, expected):
    monkeypatch.setattr(trigger, "http", lambda *args, **kwargs: (status, {}, json.dumps(body)))
    assert parse_allowed("open")("41") is expected


@pytest.mark.parametrize("status, body", [(403, "{}"), (200, "{}"), (200, "<html>")])
def test_open_mode_fails_closed(monkeypatch, status, body):
    monkeypatch.setattr(trigger, "http", lambda *args, **kwargs: (status, {}, body))
    with pytest.raises(RemoteError):
        parse_allowed("open")("41")


def test_full_run_waits_for_the_new_commit(setup):
    run = setup.start().get_json()
    assert (run["state"], run["url"]) == ("queued", None)
    setup.jenkins.item = {"executable": {"number": 7}}
    assert setup.poll(run)["state"] == "building"
    finish(setup)
    # The old version still answers healthy, which is not enough.
    waiting = setup.poll(run)
    assert (waiting["state"], waiting["url"]) == ("verifying", None)
    setup.page = NEW
    done = setup.poll(run)
    assert (done["state"], done["commit"], done["build"]) == ("online", NEW, 7)
    assert done["url"] == "https://preview.test/pr-36/"


def test_unhealthy_preview_is_not_online(setup):
    run = setup.start().get_json()
    setup.page, setup.health = NEW, "<p>ok</p>"
    finish(setup)
    assert setup.poll(run)["state"] == "verifying"
    failed = setup.poll(run, 60)
    assert (failed["state"], failed["reason"], failed["url"]) == ("failed", "verification", None)


@pytest.mark.parametrize("result, reason", [("FAILURE", "build"), ("UNSTABLE", "build"), ("ABORTED", "cancelled")])
def test_failed_build(setup, result, reason):
    run = setup.start().get_json()
    setup.page = NEW
    finish(setup, result=result)
    failed = setup.poll(run)
    assert (failed["state"], failed["reason"], failed["url"]) == ("failed", reason, None)


@pytest.mark.parametrize("description", [None, "", f"PR 37 {NEW}", "PR 36 abc"])
def test_success_without_matching_commit(setup, description):
    run = setup.start().get_json()
    finish(setup, description)
    assert setup.poll(run)["reason"] == "commit"


def test_cancelled_in_queue(setup):
    run = setup.start().get_json()
    setup.jenkins.item = {"cancelled": True}
    assert setup.poll(run)["reason"] == "cancelled"


def test_one_active_run_per_pr(setup):
    first = setup.start().get_json()
    assert setup.start().get_json()["id"] == first["id"]
    assert setup.start("37").get_json()["id"] != first["id"]
    assert setup.jenkins.started == ["36", "37"]
    finish(setup, result="FAILURE")
    setup.poll(first)
    assert setup.start().get_json()["id"] != first["id"]


def test_jenkins_outage(setup):
    run = setup.start().get_json()
    setup.jenkins.down = True
    # One missed answer after a long pause is not an outage.
    assert setup.poll(run, 300)["state"] == "queued"
    assert setup.poll(run, 61)["reason"] == "jenkins"
    assert setup.start().status_code == 502


def test_configuration_is_strict(tmp_path):
    for value in ("", "*", "36,x"):
        with pytest.raises(ValueError):
            parse_allowed(value)
    users = tmp_path / "users"
    for text in ("", "senne:plain-password\n"):
        users.write_text(text)
        with pytest.raises(ValueError):
            load_users(users)
