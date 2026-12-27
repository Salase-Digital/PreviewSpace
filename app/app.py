import os
import re

from flask import Flask, abort, jsonify, render_template, request

from app import mission
from app.build import RELEASE, build_id
from app.control import LAUNCH_SECONDS, TAP_BURST, MissionControl
from app.planet import planet_for

ID_PATTERN = re.compile(r"[0-9a-f]{16}")
MAX_SCORE = 1_000_000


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
    app = Flask(__name__)
    app.config["MAX_CONTENT_LENGTH"] = 2048
    control = control or MissionControl()
    colors = mission.theme_colors()
    build = build_id()

    def reply(state):
        response = jsonify(state | {"version": current_version(), "build": build})
        response.headers["Cache-Control"] = "no-store"
        return response

    @app.get("/")
    def index():
        version = current_version()
        planet = planet_for(version)
        return render_template(
            "index.html",
            version=version,
            planet=planet,
            headline=mission.HEADLINE,
            release=RELEASE,
            build=build,
            colors=colors,
            boot={
                "version": version,
                "build": build,
                "planet": planet,
                "colors": colors,
                "launchSeconds": LAUNCH_SECONDS,
                "maxTaps": TAP_BURST,
            },
        )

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

    @app.post("/api/runs")
    def start_run():
        return jsonify(run=control.start_run(valid_id(json_body().get("crew")))), 201

    @app.post("/api/runs/<run_id>")
    def finish_run(run_id):
        crew_id = valid_id(json_body().get("crew"))
        result = control.finish_run(crew_id, run_id, body_value("score", 0, MAX_SCORE))
        if result is None:
            abort(409)
        return reply(result)

    return app


app = create_app()
