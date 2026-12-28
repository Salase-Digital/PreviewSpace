import gzip
import os
import re
from functools import cache
from pathlib import Path

from flask import Flask, abort, jsonify, render_template, request, send_from_directory

from app.build import build_id
from app.control import GAMES, LAUNCH_SECONDS, REACTIONS, TAP_BURST, MissionControl

ID_PATTERN = re.compile(r"[0-9a-f]{16}")
MAX_SCORE = 1_000_000
STATIC = Path(__file__).parent / "static"
COMPRESSED = {".js", ".css", ".svg", ".txt"}

# The planet in the scene. It is the same for every commit until somebody changes it here.
PLANET = {
    "name": "Zaneilia",
    "kind": "lava",  # ocean, lava, ice, gas, jungle or desert
    "hue": 262,
    "rings": False,
    "moons": 3,
    "seed": 1002885671,  # shape of the surface
}


@cache
def compressed(path):
    return gzip.compress(path.read_bytes(), mtime=0)


def current_version():
    return os.environ.get("APP_VERSION") or "lokaal"


def valid_id(value):
    if not isinstance(value, str) or not ID_PATTERN.fullmatch(value):
        abort(400)
    return value


def body_value(name, low, high):
    value = json_body().get(name)
    # bool is a subclass of int, so check the exact type.
    if type(value) is not int or not low <= value <= high:
        abort(400)
    return value


def json_body():
    body = request.get_json(silent=True)
    if not isinstance(body, dict):
        abort(400)
    return body


def create_app(control=None):
    app = Flask(__name__, static_folder=None)
    app.config["MAX_CONTENT_LENGTH"] = 2048
    control = control or MissionControl()
    build = build_id()

    def reply(state):
        response = jsonify(state | {"version": current_version(), "build": build})
        response.headers["Cache-Control"] = "no-store"
        return response

    @app.get("/")
    def index():
        version = current_version()
        return render_template(
            "index.html",
            version=version,
            planet=PLANET,
            build=build,
            boot={
                "version": version,
                "build": build,
                "planet": PLANET,
                "launchSeconds": LAUNCH_SECONDS,
                "maxTaps": TAP_BURST,
            },
        )

    @app.get("/assets/<build_name>/<path:name>")
    def asset(build_name, name):
        """Files carry the build id in their path, so browsers may keep them."""
        response = send_from_directory(STATIC, name)
        if Path(name).suffix in COMPRESSED:
            response.vary.add("Accept-Encoding")
            if request.accept_encodings["gzip"] and not app.debug:
                response.direct_passthrough = False
                response.set_data(compressed(STATIC / name))
                response.headers["Content-Encoding"] = "gzip"
                response.headers.pop("ETag", None)
        current = build_name == build and not app.debug
        response.headers["Cache-Control"] = (
            "public, max-age=31536000, immutable" if current else "no-store"
        )
        return response

    @app.get("/health")
    def health():
        return jsonify(status="ok"), 200

    @app.get("/api/state")
    def state():
        return reply(control.state(valid_id(request.args.get("crew"))))

    @app.post("/api/boost")
    def boost():
        crew_id = valid_id(json_body().get("crew"))
        return reply(control.boost(crew_id, body_value("taps", 1, TAP_BURST)))

    @app.post("/api/react")
    def react():
        crew_id = valid_id(json_body().get("crew"))
        return reply(control.react(crew_id, body_value("kind", 0, REACTIONS - 1)))

    @app.post("/api/quiz")
    def start_quiz():
        return reply(control.start_quiz(valid_id(json_body().get("crew"))))

    @app.post("/api/quiz/answer")
    def answer_quiz():
        crew_id = valid_id(json_body().get("crew"))
        index = body_value("round", 1, 100) - 1
        return reply(control.answer_quiz(crew_id, index, body_value("choice", 0, 3)))

    @app.post("/api/runs")
    def start_run():
        crew_id = valid_id(json_body().get("crew"))
        game = json_body().get("game")
        if not isinstance(game, str) or game not in GAMES:
            abort(400)
        return jsonify(run=control.start_run(crew_id, game)), 201

    @app.post("/api/runs/<run_id>")
    def finish_run(run_id):
        crew_id = valid_id(json_body().get("crew"))
        result = control.finish_run(crew_id, run_id, body_value("score", 0, MAX_SCORE))
        if result is None:
            abort(409)
        return reply(result)

    return app


app = create_app()
