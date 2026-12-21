import pytest

from app.app import create_app


@pytest.fixture
def client():
    app = create_app()
    app.config.update(TESTING=True)

    with app.test_client() as client:
        yield client


def test_homepage_is_bereikbaar(client):
    response = client.get("/")

    assert response.status_code == 200
    assert b"PreviewSpace demo" in response.data


def test_healthcheck_geeft_duidelijk_antwoord(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.get_json() == {"status": "ok"}


def test_versie_komt_uit_omgeving(client, monkeypatch):
    monkeypatch.setenv("APP_VERSION", "test-versie-123")

    response = client.get("/")

    assert b"test-versie-123" in response.data


def test_standaardversie_is_lokaal(client, monkeypatch):
    monkeypatch.delenv("APP_VERSION", raising=False)

    response = client.get("/")

    assert b"Versie:" in response.data
    assert b"lokaal" in response.data


def test_onbekende_pagina_geeft_404(client):
    response = client.get("/deze-pagina-bestaat-niet")

    assert response.status_code == 404