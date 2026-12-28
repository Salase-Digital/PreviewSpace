import json
import gzip
import re
from pathlib import Path

import pytest

from app import control, quiz
from app.app import create_app
from app.build import build_id
from app.control import MissionControl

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

    assert f"assets/{build_id()}/style.css" in links
    for link in links:
        assert not link.startswith(("/", "http")), link
        assert client.get(f"/{link}").status_code == 200

    scripts = Path(__file__).parents[1] / "app" / "static" / "js"
    for script in scripts.glob("*.js"):
        assert not re.search(r"""["'`]/(?:api|assets)""", script.read_text()), script.name


# Version at the bottom of the page.


def test_footer_shows_release_and_build(client):
    footer = client.get("/").get_data(as_text=True).split("<footer>")[1]

    assert re.search(rf"Version \d+(\.\d+)+, build {build_id()}<", footer)


def test_build_changes_with_the_app(tmp_path):
    page = tmp_path / "index.html"
    page.write_bytes(b"one\ntwo\n")
    first = build_id(tmp_path)

    page.write_bytes(b"one\r\ntwo\r\n")
    assert build_id(tmp_path) == first

    page.write_bytes(b"one\nthree\n")
    assert build_id(tmp_path) != first


# Colours, easy to change in a demo pull request.


def test_site_colours_are_valid():
    """A typing mistake in a colour stops the pipeline instead of going live."""
    css = (Path(__file__).parents[1] / "app" / "static" / "style.css").read_text()
    first_block = css[css.index(":root {"):css.index("}")]
    colours = dict(re.findall(r"--(\w+): ([^;]+);", first_block))

    assert set(colours) == {"bg", "panel", "accent", "accent2", "rocket"}
    for name, colour in colours.items():
        assert re.fullmatch(r"#[0-9a-fA-F]{6}", colour), f"--{name}: {colour}"


# The look of the scene does not depend on the commit.


def boot_data(monkeypatch, version):
    monkeypatch.setenv("APP_VERSION", version)
    page = create_app().test_client().get("/").get_data(as_text=True)
    return page, json.loads(re.search(r'<script[^>]* id="boot">(.*?)</script>', page, re.S)[1])


def test_other_commit_keeps_the_same_scene(monkeypatch):
    first_page, first = boot_data(monkeypatch, "a" * 40)
    second_page, second = boot_data(monkeypatch, "b" * 40)

    assert (first.pop("version"), second.pop("version")) == ("a" * 40, "b" * 40)
    assert first == second
    assert "a" * 40 in first_page
    # Apart from the visible commit the whole page is the same.
    assert first_page.replace("a" * 40, "") == second_page.replace("b" * 40, "")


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
    clock.now += control.LAUNCH_SECONDS - 1
    for number in range(10):
        client.get(f"/api/state?crew={number:016x}")
    clock.now += 1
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
        mission_control.start_run(f"{number:016x}", "runner")

    assert len(mission_control._crew) == control.MAX_CREW
    assert len(mission_control._runs) == control.MAX_RUNS


# Game scores.


def play(client, clock, score, crew=CREW, seconds=60, game="blaster"):
    run = client.post("/api/runs", json={"crew": crew, "game": game}).get_json()["run"]
    clock.now += seconds
    return run, client.post(f"/api/runs/{run}", json={"crew": crew, "score": score})


def test_scoreboard_keeps_the_best_score_per_pilot(client, clock):
    play(client, clock, 300)
    play(client, clock, 200)
    _, response = play(client, clock, 250, OTHER)

    assert [s["score"] for s in response.get_json()["scores"]["blaster"]] == [300, 250]
    assert response.get_json()["scores"]["runner"] == []


def test_run_counts_only_once_and_only_for_its_pilot(client, clock):
    run, response = play(client, clock, 100)
    assert response.status_code == 200
    again = client.post(f"/api/runs/{run}", json={"crew": CREW, "score": 100})
    assert again.status_code == 409

    run = client.post("/api/runs", json={"crew": CREW, "game": "runner"}).get_json()["run"]
    stolen = client.post(f"/api/runs/{run}", json={"crew": OTHER, "score": 1})
    assert stolen.status_code == 409


def test_impossible_score_is_refused(client, clock):
    _, response = play(client, clock, 100_000, seconds=5)

    assert response.status_code == 409


def test_unknown_game_is_refused(client):
    for game in ("chess", None, ["runner"]):
        assert client.post("/api/runs", json={"crew": CREW, "game": game}).status_code == 400


# Quiz.


def quiz_state(client, crew=CREW):
    return client.get(f"/api/state?crew={crew}").get_json()["quiz"]


def answer(client, choice, crew=CREW, number=1):
    body = {"crew": crew, "round": number, "choice": choice}
    return client.post("/api/quiz/answer", json=body).get_json()["quiz"]


def start_quiz(client, clock):
    client.post("/api/quiz", json={"crew": CREW})
    clock.now += quiz.LOBBY_SECONDS


def right_choice(state):
    right = {text: options[0] for text, options in quiz.QUESTIONS}[state["question"]]
    return state["options"].index(right)


def test_quiz_hides_the_answer_until_the_reveal(client, clock):
    assert quiz_state(client) == {"phase": "idle"}
    start_quiz(client, clock)
    state = quiz_state(client)
    assert state["phase"] == "question"

    state = answer(client, right_choice(state))
    assert "correct" not in state and "points" not in state
    assert state["you"]["score"] == 0

    clock.now += quiz.ANSWER_SECONDS
    state = quiz_state(client)
    assert state["phase"] == "reveal"
    assert state["correct"] == state["choice"]
    assert state["you"] == {"score": 1000, "rank": 1, "players": 1}


def test_quick_right_answers_win(client, clock):
    start_quiz(client, clock)
    right = right_choice(quiz_state(client))
    answer(client, (right + 1) % 4, "a" * 16)
    clock.now += 3
    answer(client, right, OTHER)
    clock.now += 6
    answer(client, right)
    clock.now += 6

    state = quiz_state(client)
    scores = [row["score"] for row in state["ranking"]]
    assert scores == [900, 700, 0]
    assert sum(state["votes"]) == 3


def test_only_the_first_answer_in_time_counts(client, clock):
    start_quiz(client, clock)
    right = right_choice(quiz_state(client))
    answer(client, (right + 1) % 4)
    assert answer(client, right)["choice"] == (right + 1) % 4
    assert answer(client, right, OTHER, number=2)["choice"] is None

    clock.now += quiz.ANSWER_SECONDS
    assert answer(client, right, OTHER)["choice"] is None


def test_quiz_ends_and_can_start_again(client, clock):
    start_quiz(client, clock)
    first = quiz_state(client)["question"]
    client.post("/api/quiz", json={"crew": OTHER})
    assert quiz_state(client)["question"] == first

    clock.now += quiz.ROUNDS * quiz.ROUND_SECONDS
    assert quiz_state(client)["phase"] == "podium"
    clock.now += quiz.PODIUM_SECONDS
    assert quiz_state(client)["phase"] == "idle"
    client.post("/api/quiz", json={"crew": OTHER})
    assert quiz_state(client)["phase"] == "lobby"


def test_every_question_has_four_different_options():
    for text, options in quiz.QUESTIONS:
        assert len(set(options)) == 4, text


# Reactions.


def test_reactions_are_shared_briefly_and_limited(client, clock):
    for _ in range(3):
        client.post("/api/react", json={"crew": CREW, "kind": 2})
    state = client.get(f"/api/state?crew={OTHER}").get_json()
    assert state["reactions"] == [[1, 2]]

    clock.now += control.REACTION_SECONDS + 1
    assert client.get(f"/api/state?crew={OTHER}").get_json()["reactions"] == []
    assert client.post("/api/react", json={"crew": CREW, "kind": 99}).status_code == 400


# Files.


def test_files_are_compressed_and_cached_per_build(client):
    path = "vendor/three.js"
    response = client.get(f"/assets/{build_id()}/{path}", headers={"Accept-Encoding": "gzip"})
    assert response.headers["Content-Encoding"] == "gzip"
    assert "immutable" in response.headers["Cache-Control"]
    plain = client.get(f"/assets/{build_id()}/{path}")
    assert gzip.decompress(response.data) == plain.data

    assert client.get(f"/assets/old/{path}").headers["Cache-Control"] == "no-store"
    assert client.get("/assets/x/../app.py").status_code == 404


def test_previews_do_not_share_state(client):
    boost(client, 5)
    other_preview = create_app().test_client()

    assert other_preview.get(f"/api/state?crew={CREW}").get_json()["fuel"] == 0
