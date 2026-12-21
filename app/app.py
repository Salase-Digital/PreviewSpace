import os

from flask import Flask, jsonify, render_template


def create_app():
    app = Flask(__name__)

    @app.get("/")
    def index():
        version = os.environ.get("APP_VERSION") or "lokaal"
        return render_template("index.html", version=version)

    @app.get("/health")
    def health():
        return jsonify(status="ok"), 200

    return app


app = create_app()