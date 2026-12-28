import os
import shutil
import subprocess
from pathlib import Path

import pytest

SHA = "a" * 40
IMAGE = "ghcr.io/salase-digital/previewspace@sha256:" + "b" * 64


@pytest.fixture
def run(tmp_path):
    shutil.copy(Path(__file__).with_name("ssh-command.sh"), tmp_path)
    for name in ("preview.py", "promote.py"):
        (tmp_path / name).write_text("import sys\nprint(sys.argv[0].split('/')[-1], *sys.argv[1:], sep='|')\n")

    def run(command):
        env = dict(os.environ, SSH_ORIGINAL_COMMAND=command)
        return subprocess.run(["sh", tmp_path / "ssh-command.sh"], env=env, capture_output=True, text=True, cwd=tmp_path)

    return run


@pytest.mark.parametrize("command, expected", [
    (f"deploy 41 {SHA} {IMAGE}", f"preview.py|deploy|41|{SHA}|{IMAGE}"),
    ("remove 41", "preview.py|remove|41"),
    (f"promote {SHA} {IMAGE}", f"promote.py|promote|{SHA}|{IMAGE}"),
    ("rollback", "promote.py|rollback"),
    ("remove *", "preview.py|remove|*"),
])
def test_accepted(run, command, expected):
    assert run(command).stdout.strip() == expected


@pytest.mark.parametrize("command", ["", "id", "remove 41; id", "remove 41 && id", "rollback now", "promote", "sh -c id"])
def test_refused(run, command):
    result = run(command)
    assert result.returncode == 1 and result.stdout == ""
