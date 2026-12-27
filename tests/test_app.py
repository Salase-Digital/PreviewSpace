import re
from pathlib import Path

import pytest

from app import control, mission
from app.app import create_app
from app.build import RELEASE, build_id
from app.control import MissionControl
from app.planet import KINDS, planet_for

CREW = "0123456789abcdef"
OTHER = "fedcba9876543210"


class Clock:
    def __init__(self):
        self.now = 1000.0

    def __call__(self):
        return self.now


@pytest.fixture
def clock():
    return Clock()


@pytest.fixture
def client(clock):
    app = create_app(MissionControl(clock))
    app.config.update(TESTING=True)

    with app.test_client() as client:
        yield client


def boost(client, taps, crew=CREW):
    return client.post("/api/boost", json={"crew": crew, "taps": taps})


def fill_tank(client, clock):
    for _ in range(control.MIN_TARGET // control.TAP_BURST):
        state = boost(client, control.TAP_BURST).get_json()
        clock.now += 2
    return state


# Contract with the platform: preview.py and the monitoring depend on these.


def test_homepage_is_available(client):
    response = client.get("/")

    assert response.status_code == 200
    assert b"PreviewSpace demo" in response.data


def test_health_gives_the_agreed_answer(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.get_json() == {"status": "ok"}


def test_version_comes_from_the_environment(client, monkeypatch):
    commit = "44e5679" + "0" * 33
    monkeypatch.setenv("APP_VERSION", commit)

    # infra/runtime/app/preview.py searches for exactly this markup.
    assert f"<strong>{commit}</strong>" in client.get("/").get_data(as_text=True)
    assert client.get(f"/api/state?crew={CREW}").get_json()["version"] == commit


def test_version_is_escaped(client, monkeypatch):
    monkeypatch.setenv("APP_VERSION", "</script><script>alert(1)</script>")

    assert b"<script>alert(1)" not in client.get("/").data


def test_default_version(client, monkeypatch):
    monkeypatch.delenv("APP_VERSION", raising=False)

    assert b"<strong>lokaal</strong>" in client.get("/").data


def test_unknown_page_gives_404(client):
    assert client.get("/does-not-exist").status_code == 404


def test_page_only_uses_relative_urls(client):
    """A preview runs under /pr-<number>/, so /static/... would load another version."""
    page = client.get("/").get_data(as_text=True)
    links = re.findall(r'(?:src|href)="([^"#]+)"', page)

    assert "static/style.css" in links
    for link in links:
        assert not link.startswith(("/", "http")), link
        assert client.get(f"/{link}").status_code == 200

    scripts = Path(__file__).parents[1] / "app" / "static" / "js"
    for script in scripts.glob("*.js"):
        assert not re.search(r"""["'`]/(?:api|static)""", script.read_text()), script.name


# Version at the bottom of the page.


def test_footer_shows_release_and_build(client):
    footer = client.get("/").get_data(as_text=True).split("<footer>")[1]

    assert f"Version {RELEASE}, build {build_id()}" in footer


def test_build_changes_with_the_app(tmp_path):
    page = tmp_path / "index.html"
    page.write_bytes(b"one\ntwo\n")
    first = build_id(tmp_path)

    page.write_bytes(b"one\r\ntwo\r\n")
    assert build_id(tmp_path) == first

    page.write_bytes(b"one\nthree\n")
    assert build_id(tmp_path) != first


# Settings for a demo pull request.


def test_selected_theme_exists():
    assert mission.THEME in mission.THEMES


def test_unknown_theme_is_rejected():
    with pytest.raises(ValueError, match="Unknown theme"):
        mission.theme_colors("does-not-exist")


def test_headline_is_shown(client, monkeypatch):
    monkeypatch.setattr(mission, "HEADLINE", "A brand new headline")

    assert b"<h1>A brand new headline</h1>" in client.get("/").data


# Planet per commit.


def test_same_version_gives_same_planet():
    assert planet_for("abc") == planet_for("abc")
    assert planet_for("abc") != planet_for("abd")


def test_every_kind_of_planet_can_appear():
    assert {planet_for(str(i))["kind"] for i in range(200)} == set(KINDS)


# Shared launch.


def test_crew_fuels_together(client):
    boost(client, 5)
    state = boost(client, 7, OTHER).get_json()

    assert state["fuel"] == 12
    assert state["crew"] == 2
    assert [b["taps"] for b in state["boosters"]] == [7, 5]


def test_inactive_crew_is_not_counted(client, clock):
    client.get(f"/api/state?crew={OTHER}")
    clock.now += control.ACTIVE_SECONDS + 1

    assert client.get(f"/api/state?crew={CREW}").get_json()["crew"] == 1


def test_tapping_is_rate_limited(client, clock):
    boost(client, control.TAP_BURST)
    assert boost(client, control.TAP_BURST).get_json()["fuel"] == control.TAP_BURST

    clock.now += 1
    state = boost(client, control.TAP_BURST).get_json()
    assert state["fuel"] == control.TAP_BURST + control.TAPS_PER_SECOND


def test_full_tank_launches_and_starts_a_new_mission(client, clock):
    state = fill_tank(client, clock)
    assert state["launching"] and state["launches"] == 1

    assert boost(client, 1).get_json()["fuel"] == control.MIN_TARGET

    clock.now += control.LAUNCH_SECONDS
    state = client.get(f"/api/state?crew={CREW}").get_json()
    assert not state["launching"]
    assert (state["fuel"], state["launches"], state["boosters"]) == (0, 1, [])


def test_target_grows_with_the_crew(client, clock):
    fill_tank(client, clock)
    clock.now += control.LAUNCH_SECONDS
    for number in range(10):
        state = client.get(f"/api/state?crew={number:016x}")
    # The first visitor after the launch starts the mission, so launch once more.
    for number in range(3):
        state = boost(client, control.TAP_BURST, f"{number:016x}")
    clock.now += control.LAUNCH_SECONDS
    state = client.get(f"/api/state?crew={CREW}").get_json()

    assert state["target"] == control.TARGET_PER_CREW * 11


@pytest.mark.parametrize("body", [
    None, [], {}, {"crew": CREW}, {"crew": CREW, "taps": 0}, {"crew": CREW, "taps": True},
    {"crew": CREW, "taps": 9999}, {"crew": "<b>name</b>", "taps": 1}, {"crew": 5, "taps": 1},
])
def test_invalid_boost_is_refused(client, body):
    assert client.post("/api/boost", json=body).status_code == 400


def test_state_needs_a_crew_id(client):
    assert client.get("/api/state").status_code == 400


def test_memory_use_stays_bounded(clock):
    mission_control = MissionControl(clock)
    for number in range(control.MAX_CREW + 50):
        mission_control.start_run(f"{number:016x}")

    assert len(mission_control._crew) == control.MAX_CREW
    assert len(mission_control._runs) == control.MAX_RUNS


# Game scores.


def play(client, clock, score, crew=CREW, seconds=60):
    run = client.post("/api/runs", json={"crew": crew}).get_json()["run"]
    clock.now += seconds
    return run, client.post(f"/api/runs/{run}", json={"crew": crew, "score": score})


def test_scoreboard_keeps_the_best_score_per_pilot(client, clock):
    play(client, clock, 300)
    play(client, clock, 200)
    _, response = play(client, clock, 250, OTHER)

    assert [s["score"] for s in response.get_json()["scores"]] == [300, 250]


def test_run_counts_only_once_and_only_for_its_pilot(client, clock):
    run, response = play(client, clock, 100)
    assert response.status_code == 200
    again = client.post(f"/api/runs/{run}", json={"crew": CREW, "score": 100})
    assert again.status_code == 409

    run = client.post("/api/runs", json={"crew": CREW}).get_json()["run"]
    stolen = client.post(f"/api/runs/{run}", json={"crew": OTHER, "score": 1})
    assert stolen.status_code == 409


def test_impossible_score_is_refused(client, clock):
    _, response = play(client, clock, 100_000, seconds=5)

    assert response.status_code == 409


def test_previews_do_not_share_state(client):
    boost(client, 5)
    other_preview = create_app().test_client()

    assert other_preview.get(f"/api/state?crew={CREW}").get_json()["fuel"] == 0
