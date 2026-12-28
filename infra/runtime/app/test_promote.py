import pytest

import preview
import promote

OLD = "PREVIEW_IMAGE=old\nAPP_VERSION=1\nPREVIEW_PORT=8081\n"
NEW = "PREVIEW_IMAGE=new\nAPP_VERSION=2\nPREVIEW_PORT=8081\n"


@pytest.fixture
def app(tmp_path, monkeypatch):
    (tmp_path / ".env").write_text(OLD)
    monkeypatch.setattr(promote, "APP", tmp_path)
    started = []
    monkeypatch.setattr(promote, "start", lambda: started.append((tmp_path / ".env").read_text()))
    monkeypatch.setattr(preview, "verify", lambda name, commit: None)
    return tmp_path, started


def test_only_image_and_commit_change():
    assert promote.with_version(OLD, "new", "2") == NEW
    with pytest.raises(ValueError):
        promote.with_version("PREVIEW_PORT=8081\n", "new", "2")


def test_promotion_keeps_the_previous_version(app):
    folder, started = app
    promote.switch(NEW)
    assert started == [NEW]
    assert (folder / ".env").read_text() == NEW
    assert (folder / ".env.previous").read_text() == OLD


def test_failed_promotion_restores_the_running_version(app, monkeypatch):
    folder, started = app
    (folder / ".env.previous").write_text("earlier")

    def fail(name, commit):
        raise RuntimeError("not online")

    monkeypatch.setattr(preview, "verify", fail)
    with pytest.raises(RuntimeError):
        promote.switch(NEW)
    assert started == [NEW, OLD]
    assert (folder / ".env").read_text() == OLD
    assert (folder / ".env.previous").read_text() == "earlier"


def test_same_version_does_not_restart(app):
    _, started = app
    promote.switch(OLD)
    assert started == []
